import { HttpParams } from '@angular/common/http';
import { describe, expect, it } from 'vitest';
import { Livre, Page } from '../models';
import { executeMockRequest } from '../mock/mock-engine';
import { BackendClient } from './backend-client';
import { chargerSnapshot } from './backend-snapshot';
import { LivreBackend } from './backend-types';

const livre: LivreBackend = {
  id_livre: 7,
  isbn: '9782070360024',
  titre_fr: 'L’Étranger',
  titre_ar: null,
  description_fr: null,
  description_ar: null,
  quantite_totale: 2,
  annee_publication: 1942,
  prix_vente: '70.00',
  stock_vente: 3,
  editeur: { nom_fr: 'Gallimard', nom_ar: null, pays: 'France' },
  categorie: { nom_fr: 'Roman', nom_ar: null },
  auteurs: [{ nom_fr: 'Camus', nom_ar: null, prenom_fr: 'Albert', prenom_ar: null, nationalite: 'Française' }],
  nb_exemplaires_disponibles: 1,
};

/** Faux client : répond selon le chemin, sans réseau. */
function client(reponses: Record<string, unknown>): BackendClient {
  const lire = (chemin: string) => {
    if (!(chemin in reponses)) throw new Error(`appel inattendu ${chemin}`);
    return Promise.resolve(reponses[chemin]);
  };
  return { get: lire, toutesLesPages: lire } as unknown as BackendClient;
}

const lister = (db: Parameters<typeof executeMockRequest>[0], path: string) =>
  executeMockRequest(db, {
    method: 'GET',
    path,
    query: new HttpParams(),
    body: null,
    authorization: null,
    utilisateur: null,
  });

describe('backend-snapshot', () => {
  it('visiteur : référentiels reconstitués, disponibilité du catalogue public, prix en nombre', async () => {
    const snap = await chargerSnapshot(client({ '/catalogue/livres': [livre] }), false);
    const store = { get: () => snap.db, set: () => undefined };

    const page = lister(store, '/livres').body as Page<Livre>;
    expect(page.total).toBe(1);
    const l = page.items[0];
    expect(l.prix_vente).toBe(70);
    expect(l.nb_exemplaires_disponibles).toBe(1);
    expect(l.quantite_totale).toBe(2);
    expect(l.categorie?.nom).toBe('Roman');
    expect(l.auteurs.map((a) => `${a.prenom} ${a.nom}`)).toEqual(['Albert Camus']);
    expect(snap.moi).toBeNull();
  });

  it('adhérent : ids réels des référentiels, emprunts et amendes, super_admin → admin', async () => {
    const snap = await chargerSnapshot(
      client({
        '/compte/moi': {
          id_utilisateur: 3,
          nom: 'El Amrani',
          prenom: 'Salma',
          email: 'adherent@exlibris.ma',
          role: 'adherent',
          pic_profile: null,
          telephone: null,
          date_inscription: '2026-01-10',
          actif: true,
          doit_changer_mot_de_passe: false,
        },
        '/catalogue/livres': [livre],
        '/categories': [{ id_categorie: 12, nom_fr: 'Roman', nom_ar: null }],
        '/editeurs': [{ id_editeur: 4, nom_fr: 'Gallimard', nom_ar: null, pays: 'France' }],
        '/auteurs': [{ id_auteur: 9, nom_fr: 'Camus', nom_ar: null, prenom_fr: 'Albert', prenom_ar: null, nationalite: 'Française' }],
        '/exemplaires': [
          {
            id_exemplaire: 1,
            code_barre: 'BIB-007-01',
            etat: 'bon',
            statut: 'emprunte',
            id_livre: 7,
          },
          {
            id_exemplaire: 2,
            code_barre: 'BIB-007-02',
            etat: 'bon',
            statut: 'disponible',
            id_livre: 7,
          },
        ],
        '/emprunts': [
          {
            id_emprunt: 5,
            id_utilisateur: 3,
            id_exemplaire: 1,
            date_emprunt: '2026-11-01',
            date_retour_prevue: '2026-11-29',
            date_retour_effective: null,
            amendes: [{ id_amende: 2, id_emprunt: 5, montant: '15.00', payee: false }],
          },
        ],
        '/reservations': [
          {
            id_reservation: 1,
            id_utilisateur: 3,
            id_livre: 7,
            date_reservation: '2026-10-01T09:00:00',
            statut: 'annulee',
          },
          {
            id_reservation: 4,
            id_utilisateur: 3,
            id_livre: 7,
            date_reservation: '2026-12-01T09:00:00',
            statut: 'en_attente',
          },
        ],
        '/paniers': [],
        '/commandes': [],
      }),
      true,
    );

    const l = snap.db.livres[0];
    expect(l.id_categorie).toBe(12);
    expect(l.id_editeur).toBe(4);
    expect(l.auteurs).toEqual([9]);
    expect(snap.db.emprunts[0].code_barre).toBe('BIB-007-01');
    expect(snap.db.amendes[0].montant).toBe(15);
    // Une réservation par (utilisateur, livre) : celle en cours l'emporte.
    expect(snap.db.reservations).toHaveLength(1);
    expect(snap.index.reservations.get('3:7')).toBe(4);
    expect(snap.index.exemplaires.get('BIB-007-02')).toBe(2);
    expect(snap.db._meta.exemplaires_inconnus).toBe(false);
  });

  it('mot de passe temporaire : seules les données publiques sont lues', async () => {
    const snap = await chargerSnapshot(
      client({
        '/compte/moi': {
          id_utilisateur: 8,
          nom: 'Nouveau',
          prenom: 'Membre',
          email: 'n@mail.ma',
          role: 'super_admin',
          pic_profile: null,
          telephone: null,
          date_inscription: '2026-12-11',
          actif: true,
          doit_changer_mot_de_passe: true,
        },
        '/catalogue/livres': [livre],
      }),
      true,
    );
    expect(snap.motDePasseTemporaire).toBe(true);
    expect(snap.moi?.role).toBe('admin');
    expect(snap.db.exemplaires).toEqual([]);
  });
});
