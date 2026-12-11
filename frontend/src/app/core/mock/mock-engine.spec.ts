import { HttpParams } from '@angular/common/http';
import dbJson from '../../../assets/mock/db.json';
import { API_PATHS, apiUrl } from '../api/api-endpoints';
import {
  Amende,
  Commande,
  Emprunt,
  Livre,
  Page,
  Panier,
  RetourEmprunt,
  TokenResponse,
  ValidationPanier,
} from '../models';
import { MockDb } from './mock-db.model';
import { rebaserDates } from './mock-database';
import { executeMockRequest, MockStore } from './mock-engine';
import { addDays, today } from './mock-utils';

/**
 * Tests du faux backend sur le vrai jeu de données : vérifient les règles de
 * gestion et le format des réponses (ce que le backend FastAPI devra respecter).
 */
interface Options {
  body?: unknown;
  query?: Record<string, string>;
  token?: string;
}

describe('Faux backend', () => {
  let store: MockStore;
  let db: () => MockDb;

  const call = (method: string, path: string, opts: Options = {}) =>
    executeMockRequest(store, {
      method,
      path,
      query: new HttpParams({ fromObject: opts.query ?? {} }),
      body: opts.body ?? null,
      authorization: opts.token ? `Bearer ${opts.token}` : null,
    });

  const login = (email: string) => {
    const res = call('POST', '/auth/login', { body: { email, mot_de_passe: 'password123' } });
    expect(res.status).toBe(200);
    return (res.body as TokenResponse).access_token;
  };
  let admin: string;
  let salma: string; // adhérente id 3

  beforeEach(() => {
    let data = rebaserDates(structuredClone(dbJson) as unknown as MockDb);
    store = { get: () => data, set: (d) => (data = d) };
    db = () => store.get();
    admin = login('admin@exlibris.ma');
    salma = login('adherent@exlibris.ma');
  });

  describe('api-endpoints', () => {
    it('construit les URLs avec les paramètres', () => {
      expect(apiUrl(API_PATHS.reservations.detail, { id_utilisateur: 3, id_livre: 8 })).toBe(
        '/api/reservations/3/8',
      );
    });
  });

  describe('Routage et format FastAPI', () => {
    it('renvoie 404 { detail } pour une route inconnue et 405 pour une méthode non gérée', () => {
      expect(call('GET', '/inconnu')).toEqual({ status: 404, body: { detail: 'Not Found' } });
      // Règle 11 : pas de suppression d'utilisateur
      expect(call('DELETE', '/utilisateurs/3', { token: admin }).status).toBe(405);
    });

    it('privilégie le segment littéral (/commandes/moi) au paramètre (/commandes/:id)', () => {
      const res = call('GET', '/commandes/moi', { token: salma });
      expect(res.status).toBe(200);
      expect((res.body as Page<Commande>).items.every((c) => c.id_utilisateur === 3)).toBe(true);
    });
  });

  describe('Auth', () => {
    it('refuse un mauvais mot de passe (401) et un compte désactivé (403)', () => {
      const faux = call('POST', '/auth/login', {
        body: { email: 'admin@exlibris.ma', mot_de_passe: 'x' },
      });
      expect(faux.status).toBe(401);
      const inactif = call('POST', '/auth/login', {
        body: { email: 'lucas.moreau@mail.com', mot_de_passe: 'password123' },
      });
      expect(inactif.status).toBe(403);
    });

    it('ne renvoie jamais le mot de passe', () => {
      const me = call('GET', '/auth/me', { token: salma });
      expect(me.body).not.toHaveProperty('mot_de_passe');
    });

    it('inscrit un adhérent et refuse un e-mail déjà utilisé (409)', () => {
      const body = { nom: 'Test', prenom: 'Zoé', email: 'zoe@test.ma', mot_de_passe: 'motdepasse' };
      const res = call('POST', '/auth/register', { body });
      expect(res.status).toBe(201);
      expect((res.body as TokenResponse).utilisateur.role).toBe('adherent');
      expect(call('POST', '/auth/register', { body }).status).toBe(409);
    });
  });

  describe('Livres', () => {
    it('pagine, recherche sans accents et filtre', () => {
      const page = call('GET', '/livres', { query: { size: '5', page: '2' } }).body as Page<Livre>;
      expect(page).toMatchObject({ total: 30, page: 2, size: 5 });
      expect(page.items).toHaveLength(5);

      const etranger = call('GET', '/livres', { query: { q: 'etranger' } }).body as Page<Livre>;
      expect(etranger.items.map((l) => l.titre)).toContain('L’Étranger');

      const info = call('GET', '/livres', { query: { categorie: '4' } }).body as Page<Livre>;
      expect(info.items.every((l) => l.categorie?.nom === 'Informatique')).toBe(true);

      const enVente = call('GET', '/livres', { query: { en_vente: 'true', size: '100' } })
        .body as Page<Livre>;
      expect(enVente.items.every((l) => l.prix_vente !== null && l.stock_vente > 0)).toBe(true);
    });

    it('renvoie un livre enrichi (auteurs, éditeur, disponibilité)', () => {
      const livre = call('GET', '/livres/29').body as Livre;
      expect(livre.auteurs.map((a) => a.nom)).toEqual(['Hunt', 'Thomas']);
      expect(livre.editeur?.nom).toBe('Pearson');
      expect(livre.nb_exemplaires_disponibles).toBe(1);
    });

    it('contrôle les droits et l’unicité de l’ISBN', () => {
      const body = { isbn: '9782070360024', titre: 'Nouveau', auteurs: [2], stock_vente: 0 };
      expect(call('POST', '/livres', { body }).status).toBe(401);
      expect(call('POST', '/livres', { body, token: salma }).status).toBe(403);
      expect(call('POST', '/livres', { body, token: admin }).status).toBe(201);
      expect(call('POST', '/livres', { body, token: admin })).toMatchObject({ status: 409 });
      expect(
        call('POST', '/livres', {
          body: { ...body, isbn: '9782070360031', auteurs: [] },
          token: admin,
        }).status,
      ).toBe(400);
    });

    it('recommande des livres du même auteur ou de la même catégorie', () => {
      const recos = call('GET', '/livres/4/recommandations').body as Livre[];
      expect(recos.length).toBeGreaterThan(0);
      expect(recos[0].auteurs.some((a) => a.nom === 'Camus')).toBe(true);
      expect(recos.some((l) => l.id_livre === 4)).toBe(false);
    });
  });

  describe('Emprunts', () => {
    it('règle 3 : refuse un second emprunt sur un exemplaire non rendu (409)', () => {
      const res = call('POST', '/emprunts', {
        token: admin,
        body: { id_utilisateur: 4, code_barre: 'BIB-001-01' },
      });
      expect(res).toEqual({ status: 409, body: { detail: 'Cet exemplaire est déjà emprunté' } });
    });

    it('règle 2 : refuse un emprunt pour un adhérent désactivé', () => {
      const res = call('POST', '/emprunts', {
        token: admin,
        body: { id_utilisateur: 10, code_barre: 'BIB-001-03' },
      });
      expect(res.status).toBe(409);
    });

    it('crée un emprunt de 28 jours et passe l’exemplaire à « emprunte »', () => {
      const res = call('POST', '/emprunts', {
        token: admin,
        body: { id_utilisateur: 4, code_barre: 'bib-001-03' },
      });
      expect(res.status).toBe(201);
      const e = res.body as Emprunt;
      expect(e.date_retour_prevue).toBe(addDays(today(), 28));
      expect(e.date_retour_effective).toBeNull();
      expect(db().exemplaires.find((x) => x.code_barre === 'BIB-001-03')?.statut).toBe('emprunte');
    });

    it('règle 4 : refuse une date de retour antérieure à l’emprunt', () => {
      const body = {
        id_utilisateur: 4,
        code_barre: 'BIB-001-03',
        date_retour_prevue: addDays(today(), -1),
      };
      expect(call('POST', '/emprunts', { token: admin, body }).status).toBe(400);
    });

    it('retour en retard : exemplaire disponible + amende de 5 DH par jour', () => {
      // Emprunt 10 : BIB-024-01, 17 jours de retard
      const res = call('POST', '/emprunts/10/retour', { token: admin });
      expect(res.status).toBe(200);
      const { emprunt, amende } = res.body as RetourEmprunt;
      expect(emprunt.date_retour_effective).toBe(today());
      expect(amende).toMatchObject({ montant: 17 * 5, payee: false, id_emprunt: 10 });
      expect(db().exemplaires.find((x) => x.code_barre === 'BIB-024-01')?.statut).toBe(
        'disponible',
      );
      expect(call('POST', '/emprunts/10/retour', { token: admin }).status).toBe(409);
    });

    it('filtre les emprunts en retard', () => {
      const page = call('GET', '/emprunts', { token: admin, query: { en_retard: 'true' } })
        .body as Page<Emprunt>;
      expect(page.total).toBe(5);
      expect(page.items.every((e) => e.en_retard && e.jours_retard > 0)).toBe(true);
    });
  });

  describe('Réservations', () => {
    it('« prête » met un exemplaire de côté, « honorée » crée l’emprunt', () => {
      // Salma (3) réserve Le Pays des autres (18)
      expect(call('POST', '/reservations', { token: salma, body: { id_livre: 18 } }).status).toBe(
        201,
      );
      expect(call('POST', '/reservations', { token: salma, body: { id_livre: 18 } }).status).toBe(
        409,
      );

      call('PATCH', '/reservations/3/18', { token: admin, body: { statut: 'prete' } });
      expect(
        db().exemplaires.filter((x) => x.id_livre === 18 && x.statut === 'reserve'),
      ).toHaveLength(1);

      const res = call('PATCH', '/reservations/3/18', {
        token: admin,
        body: { statut: 'honoree' },
      });
      expect(res.status).toBe(200);
      expect(
        db().emprunts.some(
          (e) =>
            e.id_utilisateur === 3 &&
            e.code_barre.startsWith('BIB-018') &&
            !e.date_retour_effective,
        ),
      ).toBe(true);
    });

    it('un adhérent peut seulement annuler sa propre réservation', () => {
      expect(
        call('PATCH', '/reservations/3/3', { token: salma, body: { statut: 'prete' } }).status,
      ).toBe(403);
      expect(
        call('PATCH', '/reservations/5/8', { token: salma, body: { statut: 'annulee' } }).status,
      ).toBe(403);
      expect(
        call('PATCH', '/reservations/3/3', { token: salma, body: { statut: 'annulee' } }).status,
      ).toBe(200);
    });
  });

  describe('Panier et commandes', () => {
    it('règles 5 et 6 : un panier actif, un livre une seule fois, réservation = quantité 1', () => {
      const panier = call('GET', '/panier', { token: salma }).body as Panier;
      expect(panier.id_panier).toBe(1);
      expect(
        call('POST', '/panier/lignes', {
          token: salma,
          body: { id_livre: 18, type_action: 'achat' },
        }).status,
      ).toBe(409);

      const res = call('POST', '/panier/lignes', {
        token: salma,
        body: { id_livre: 1, type_action: 'reservation', quantite: 3 },
      });
      expect((res.body as Panier).lignes.find((l) => l.id_livre === 1)?.quantite).toBe(1);
    });

    it('règle 9 : refuse un achat au-delà du stock ou d’un livre non vendu', () => {
      expect(
        call('POST', '/panier/lignes', {
          token: salma,
          body: { id_livre: 25, type_action: 'achat' },
        }).status,
      ).toBe(409);
      expect(
        call('POST', '/panier/lignes', {
          token: salma,
          body: { id_livre: 3, type_action: 'achat' },
        }).status,
      ).toBe(400);
      expect(
        call('PATCH', '/panier/lignes/18', { token: salma, body: { quantite: 99 } }).status,
      ).toBe(409);
    });

    it('les admins n’ont pas de panier (règle 2)', () => {
      expect(call('GET', '/panier', { token: admin }).status).toBe(403);
    });

    it('validation : commande (prix copiés, stock décrémenté) + réservations + panier validé', () => {
      const stockAvant = db().livres.find((l) => l.id_livre === 26)?.stock_vente ?? 0;
      const res = call('POST', '/panier/valider', { token: salma });
      expect(res.status).toBe(200);
      const { panier, commande, reservations } = res.body as ValidationPanier;

      expect(panier.statut).toBe('valide');
      expect(commande?.statut).toBe('en_attente');
      // Le Pays des autres 1 × 110 + Brèves réponses 2 × 120 (règles 7 et 8)
      expect(commande?.montant_total).toBe(110 + 2 * 120);
      expect(commande?.lignes.map((l) => l.prix_unitaire).sort()).toEqual([110, 120]);
      expect(db().livres.find((l) => l.id_livre === 26)?.stock_vente).toBe(stockAvant - 2);
      expect(reservations.map((r) => [r.id_livre, r.statut])).toEqual([[23, 'en_attente']]);

      // Un nouveau panier vide est créé ensuite
      const nouveau = call('GET', '/panier', { token: salma }).body as Panier;
      expect(nouveau.id_panier).not.toBe(1);
      expect(nouveau.lignes).toHaveLength(0);
      expect(call('POST', '/panier/valider', { token: salma }).status).toBe(400);
    });

    it('transaction : une validation en échec ne modifie rien', () => {
      db().livres.find((l) => l.id_livre === 26)!.stock_vente = 1; // stock devenu insuffisant
      const avant = JSON.stringify(db());
      expect(call('POST', '/panier/valider', { token: salma }).status).toBe(409);
      expect(JSON.stringify(db())).toBe(avant);
    });

    it('annuler une commande remet les livres en stock ; transitions contrôlées', () => {
      const stockAvant = db().livres.find((l) => l.id_livre === 4)?.stock_vente ?? 0;
      expect(
        call('PATCH', '/commandes/4/statut', { token: admin, body: { statut: 'livree' } }).status,
      ).toBe(409);
      expect(
        call('PATCH', '/commandes/4/statut', { token: admin, body: { statut: 'annulee' } }).status,
      ).toBe(200);
      expect(db().livres.find((l) => l.id_livre === 4)?.stock_vente).toBe(stockAvant + 1);
    });

    it('une commande n’est visible que par son propriétaire ou un admin', () => {
      expect(call('GET', '/commandes/2', { token: salma }).status).toBe(403);
      expect(call('GET', '/commandes/1', { token: salma }).status).toBe(200);
    });
  });

  describe('Amendes, utilisateurs, statistiques', () => {
    it('paie une amende une seule fois', () => {
      const res = call('PATCH', '/amendes/2/payer', { token: admin });
      expect((res.body as Amende).payee).toBe(true);
      expect(call('PATCH', '/amendes/2/payer', { token: admin }).status).toBe(409);
    });

    it('désactive un compte (règle 11) : le token devient invalide', () => {
      expect(call('PATCH', '/utilisateurs/3/desactiver', { token: admin }).status).toBe(200);
      expect(call('GET', '/auth/me', { token: salma }).status).toBe(401);
      expect(call('PATCH', '/utilisateurs/1/desactiver', { token: admin }).status).toBe(409);
    });

    it('calcule les statistiques du tableau de bord', () => {
      const stats = call('GET', '/stats/dashboard', { token: admin }).body as Record<
        string,
        unknown
      >;
      expect(stats).toMatchObject({
        nb_livres: 30,
        nb_exemplaires: 60,
        emprunts_en_cours: 13,
        emprunts_en_retard: 5,
        amendes_impayees: { nombre: 2, montant: 95 },
      });
      expect(stats['emprunts_par_mois']).toHaveLength(12);
    });
  });

  describe('Filtres des listes admin (étape 8)', () => {
    it('retrouve le prêt en cours d’un code-barres exact (retour au comptoir)', () => {
      const ouvert = db().emprunts.find((e) => e.date_retour_effective === null)!;
      const res = call('GET', '/emprunts', {
        token: admin,
        query: { code_barre: ouvert.code_barre.toLowerCase(), en_cours: 'true' },
      });
      const page = res.body as Page<Emprunt>;
      expect(page.total).toBe(1);
      expect(page.items[0].id_emprunt).toBe(ouvert.id_emprunt);
    });

    it('recherche par adhérent dans les réservations, commandes et amendes', () => {
      for (const path of ['/reservations', '/commandes', '/amendes']) {
        const page = call('GET', path, { token: admin, query: { q: 'el amrani', size: '100' } })
          .body as Page<{ utilisateur: { id_utilisateur: number } }>;
        expect(page.items.length).toBeGreaterThan(0);
        expect(page.items.every((x) => x.utilisateur.id_utilisateur === 3)).toBe(true);
      }
    });
  });

  describe('Recalage des dates', () => {
    it('décale toutes les dates de l’écart avec la date de référence', () => {
      const brut = structuredClone(dbJson) as unknown as MockDb;
      const ref = brut._meta.date_reference;
      const recale = rebaserDates(structuredClone(brut), addDays(ref, 10));
      expect(recale.emprunts[0].date_emprunt).toBe(addDays(brut.emprunts[0].date_emprunt, 10));
      expect(recale.commandes[0].date_commande).toBe(addDays(brut.commandes[0].date_commande, 10));
      expect(recale._meta.date_reference).toBe(addDays(ref, 10));
    });
  });
});
