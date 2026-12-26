/**
 * Écritures du contrat (docs/API.md) traduites en appels au vrai backend.
 *
 * Avant d'arriver ici, chaque requête a été rejouée par le handler du mock sur
 * une copie du snapshot (`apres`) : les règles de gestion et les messages
 * d'erreur sont donc ceux du frontend, et `apres` indique l'effet attendu
 * (ex. quel exemplaire mettre de côté). Il reste à l'appliquer côté backend,
 * puis à relire le backend pour répondre avec les vrais ids.
 */
import { API_PATHS } from '../api/api-endpoints';
import { AMENDE_PAR_JOUR, DUREE_EMPRUNT_JOURS } from '../config/app.constants';
import {
  livreRow,
  toAmende,
  toCommande,
  toEmprunt,
  toExemplaire,
  toLivre,
  toPanier,
  toReservation,
} from '../mock/mock-mappers';
import { MockDb, PanierRow, ReservationRow } from '../mock/mock-db.model';
import { MockResponse, created, noContent, ok } from '../mock/mock-router';
import { addDays, Body, diffDays, today } from '../mock/mock-utils';
import { BackendClient, erreur } from './backend-client';
import {
  cleLignePanier,
  cleReservation,
  Snapshot,
  versAuteur,
  versCategorie,
  versEditeur,
  versUtilisateur,
} from './backend-snapshot';
import {
  AuteurBackend,
  CategorieBackend,
  EditeurBackend,
  CommandeBackend,
  CompteTemporaireBackend,
  EmpruntBackend,
  ExemplaireBackend,
  LivreBackend,
  PanierBackend,
  PanierValideBackend,
  ReservationBackend,
  UtilisateurBackend,
} from './backend-types';
import { enregistrerPhoto } from './photos';

export interface EcritureContexte {
  client: BackendClient;
  snap: Snapshot;
  /** Base après exécution du handler mock (null si la route n'est pas validée par le mock). */
  apres: MockDb | null;
  params: Readonly<Record<string, string>>;
  body: Body;
  /** Relit le backend (après écriture) pour répondre avec l'état réel. */
  relire: () => Promise<Snapshot>;
}

export type Ecriture = (ctx: EcritureContexte) => Promise<MockResponse>;

const id = (ctx: EcritureContexte, cle = 'id') => Number(ctx.params[cle]);
const str = (b: Body, cle: string) => (typeof b[cle] === 'string' ? (b[cle] as string).trim() : '');
const strOuNull = (b: Body, cle: string) => str(b, cle) || null;
const isbnNormalise = (b: Body) => str(b, 'isbn').replace(/[\s-]/g, '');

function requis<T>(v: T | undefined | null, detail: string): T {
  if (v === undefined || v === null) throw erreur(404, detail);
  return v;
}

const exemplaireId = (snap: Snapshot, code: string) =>
  requis(snap.index.exemplaires.get(code), `Aucun exemplaire avec le code-barres « ${code} »`);

const reservationId = (snap: Snapshot, u: number, l: number) =>
  requis(snap.index.reservations.get(cleReservation(u, l)), 'Réservation introuvable');

const panierActif = (db: MockDb, idUtilisateur: number): PanierRow | undefined =>
  db.paniers.find((p) => p.id_utilisateur === idUtilisateur && p.statut === 'actif');

const majStatutExemplaire = (client: BackendClient, idExemplaire: number, statut: string) =>
  client.patch<ExemplaireBackend>(`/exemplaires/${idExemplaire}`, { statut });

// =============================================================================
//  LIVRES ET RÉFÉRENTIELS
// =============================================================================
function corpsLivre(b: Body) {
  const prix =
    b['prix_vente'] === null || b['prix_vente'] === undefined ? null : Number(b['prix_vente']);
  return {
    titre_fr: str(b, 'titre'),
    titre_ar: strOuNull(b, 'titre_ar'),
    description_fr: strOuNull(b, 'description'),
    description_ar: strOuNull(b, 'description_ar'),
    annee_publication: (b['annee_publication'] as number | null) ?? null,
    prix_vente: prix,
    stock_vente: prix === null ? 0 : Number(b['stock_vente'] ?? 0),
    id_editeur: (b['id_editeur'] as number | null) ?? null,
    id_categorie: (b['id_categorie'] as number | null) ?? null,
    auteur_ids: (b['auteurs'] as number[]) ?? [],
  };
}

const livres: Record<string, Ecriture> = {
  [`POST ${API_PATHS.livres.liste}`]: async (ctx) => {
    const l = await ctx.client.post<LivreBackend>('/catalogue/livres', {
      ...corpsLivre(ctx.body),
      isbn: isbnNormalise(ctx.body),
      quantite_totale: 0, // les exemplaires sont ajoutés ensuite
    });
    const s = await ctx.relire();
    return created(toLivre(s.db, livreRow(s.db, l.id_livre)));
  },

  [`PUT ${API_PATHS.livres.detail}`]: async (ctx) => {
    const actuel = livreRow(ctx.snap.db, id(ctx));
    if (isbnNormalise(ctx.body) !== actuel.isbn) {
      throw erreur(400, 'L’ISBN d’un livre ne peut pas être modifié.');
    }
    await ctx.client.patch(`/catalogue/livres/${actuel.id_livre}`, corpsLivre(ctx.body));
    const s = await ctx.relire();
    return ok(toLivre(s.db, livreRow(s.db, actuel.id_livre)));
  },

  [`DELETE ${API_PATHS.livres.detail}`]: async (ctx) => {
    await ctx.client.delete(`/catalogue/livres/${id(ctx)}`);
    return noContent();
  },
};

/** Auteurs, éditeurs, catégories : mêmes chemins, PUT du contrat → PATCH du backend. */
/** Nom de champ côté backend : les champs bilingues deviennent leur version _fr. */
const versCleBackend = (champ: string) =>
  ['nom', 'prenom', 'titre', 'description'].includes(champ) ? `${champ}_fr` : champ;

function referentiel<B>(
  paths: { liste: string; detail: string },
  champs: string[],
  versContrat: (r: B) => unknown,
): Record<string, Ecriture> {
  const corps = (b: Body) =>
    Object.fromEntries(champs.map((c) => [versCleBackend(c), strOuNull(b, c)]));
  return {
    [`POST ${paths.liste}`]: async (ctx) =>
      created(versContrat(await ctx.client.post<B>(paths.liste, corps(ctx.body)))),
    [`PUT ${paths.detail}`]: async (ctx) =>
      ok(versContrat(await ctx.client.patch<B>(`${paths.liste}/${id(ctx)}`, corps(ctx.body)))),
    [`DELETE ${paths.detail}`]: async (ctx) => {
      await ctx.client.delete(`${paths.liste}/${id(ctx)}`);
      return noContent();
    },
  };
}

const referentiels: Record<string, Ecriture> = {
  ...referentiel<AuteurBackend>(
    API_PATHS.auteurs,
    ['nom', 'nom_ar', 'prenom', 'prenom_ar', 'nationalite'],
    versAuteur,
  ),
  ...referentiel<EditeurBackend>(API_PATHS.editeurs, ['nom', 'nom_ar', 'pays'], versEditeur),
  ...referentiel<CategorieBackend>(API_PATHS.categories, ['nom', 'nom_ar'], versCategorie),
};

// =============================================================================
//  EXEMPLAIRES
// =============================================================================
const exemplaires: Record<string, Ecriture> = {
  [`POST ${API_PATHS.exemplaires.liste}`]: async (ctx) => {
    const code = str(ctx.body, 'code_barre').toUpperCase();
    const idLivre = Number(ctx.body['id_livre']);
    await ctx.client.post<ExemplaireBackend>('/exemplaires', {
      code_barre: code,
      id_livre: idLivre,
      etat: ctx.body['etat'],
      statut: ctx.body['statut'] ?? 'disponible',
    });
    // Le backend ne tient pas quantite_totale à jour lui-même.
    const nb = ctx.snap.db.exemplaires.filter((x) => x.id_livre === idLivre).length + 1;
    await ctx.client.patch(`/catalogue/livres/${idLivre}`, { quantite_totale: nb });
    const s = await ctx.relire();
    return created(
      toExemplaire(
        s.db,
        requis(
          s.db.exemplaires.find((x) => x.code_barre === code),
          code,
        ),
      ),
    );
  },

  [`PATCH ${API_PATHS.exemplaires.detail}`]: async (ctx) => {
    const code = ctx.params['code_barre'];
    const corps: Record<string, unknown> = {};
    if (ctx.body['etat']) corps['etat'] = ctx.body['etat'];
    if (ctx.body['statut']) corps['statut'] = ctx.body['statut'];
    await ctx.client.patch(`/exemplaires/${exemplaireId(ctx.snap, code)}`, corps);
    const s = await ctx.relire();
    return ok(
      toExemplaire(
        s.db,
        requis(
          s.db.exemplaires.find((x) => x.code_barre === code),
          code,
        ),
      ),
    );
  },
};

// =============================================================================
//  EMPRUNTS
// =============================================================================

/**
 * Prêt d'un exemplaire. Le backend refuse un exemplaire qui n'est pas « disponible » :
 * un exemplaire mis de côté pour CET adhérent est d'abord remis disponible.
 * Si l'adhérent avait une réservation « prête » pour ce livre, elle devient « honorée ».
 */
async function preter(
  ctx: EcritureContexte,
  idUtilisateur: number,
  code: string,
  dateEmprunt: string,
  dateRetour: string,
): Promise<EmpruntBackend> {
  const { db, index } = ctx.snap;
  const x = requis(
    db.exemplaires.find((e) => e.code_barre === code),
    code,
  );
  const idExemplaire = exemplaireId(ctx.snap, code);
  const reservation = db.reservations.find(
    (r) => r.id_utilisateur === idUtilisateur && r.id_livre === x.id_livre && r.statut === 'prete',
  );

  if (x.statut === 'reserve') await majStatutExemplaire(ctx.client, idExemplaire, 'disponible');
  let emprunt: EmpruntBackend;
  try {
    emprunt = await ctx.client.post<EmpruntBackend>('/emprunts', {
      id_utilisateur: idUtilisateur,
      id_exemplaire: idExemplaire,
      date_emprunt: dateEmprunt,
      date_retour_prevue: dateRetour,
    });
  } catch (e) {
    if (x.statut === 'reserve') await majStatutExemplaire(ctx.client, idExemplaire, 'reserve');
    throw e;
  }

  if (reservation) {
    await ctx.client.patch(`/reservations/${reservationId(ctx.snap, idUtilisateur, x.id_livre)}`, {
      statut: 'honoree',
    });
    // Un autre exemplaire avait été mis de côté : il retourne en rayon.
    if (x.statut !== 'reserve') {
      const misDeCote = db.exemplaires.find(
        (e) => e.id_livre === x.id_livre && e.statut === 'reserve',
      );
      const idMisDeCote = misDeCote && index.exemplaires.get(misDeCote.code_barre);
      if (idMisDeCote) await majStatutExemplaire(ctx.client, idMisDeCote, 'disponible');
    }
  }
  return emprunt;
}

const emprunts: Record<string, Ecriture> = {
  [`POST ${API_PATHS.emprunts.liste}`]: async (ctx) => {
    // Le handler mock a calculé les dates par défaut (aujourd'hui, +28 jours).
    const prevu = requis(ctx.apres?.emprunts.at(-1), 'Emprunt introuvable');
    const e = await preter(
      ctx,
      prevu.id_utilisateur,
      prevu.code_barre,
      prevu.date_emprunt,
      prevu.date_retour_prevue,
    );
    const s = await ctx.relire();
    return created(
      toEmprunt(
        s.db,
        requis(
          s.db.emprunts.find((x) => x.id_emprunt === e.id_emprunt),
          'Emprunt',
        ),
      ),
    );
  },

  [`POST ${API_PATHS.emprunts.retour}`]: async (ctx) => {
    const idEmprunt = id(ctx);
    const avant = requis(
      ctx.snap.db.emprunts.find((e) => e.id_emprunt === idEmprunt),
      'Emprunt introuvable',
    );
    const jour = today();
    await ctx.client.post(`/emprunts/${idEmprunt}/retour`, { date_retour_effective: jour });
    // Le backend ne crée pas l'amende : 5 DH par jour de retard.
    const joursRetard = diffDays(avant.date_retour_prevue, jour);
    let idAmende: number | null = null;
    if (joursRetard > 0) {
      const a = await ctx.client.post<{ id_amende: number }>('/amendes', {
        id_emprunt: idEmprunt,
        montant: joursRetard * AMENDE_PAR_JOUR,
      });
      idAmende = a.id_amende;
    }
    const s = await ctx.relire();
    const emprunt = requis(
      s.db.emprunts.find((e) => e.id_emprunt === idEmprunt),
      'Emprunt',
    );
    const amende = idAmende === null ? null : s.db.amendes.find((a) => a.id_amende === idAmende);
    return ok({
      emprunt: toEmprunt(s.db, emprunt),
      amende: amende ? toAmende(s.db, amende) : null,
    });
  },
};

// =============================================================================
//  RÉSERVATIONS ET AMENDES
// =============================================================================
const reservationRow = (db: MockDb, u: number, l: number): ReservationRow =>
  requis(
    db.reservations.find((r) => r.id_utilisateur === u && r.id_livre === l),
    'Réservation introuvable',
  );

const reservations: Record<string, Ecriture> = {
  [`POST ${API_PATHS.reservations.liste}`]: async (ctx) => {
    const r = await ctx.client.post<ReservationBackend>('/reservations', {
      id_livre: ctx.body['id_livre'],
    });
    const s = await ctx.relire();
    return created(toReservation(s.db, reservationRow(s.db, r.id_utilisateur, r.id_livre)));
  },

  [`PATCH ${API_PATHS.reservations.detail}`]: async (ctx) => {
    const u = id(ctx, 'id_utilisateur');
    const l = id(ctx, 'id_livre');
    const { snap, client } = ctx;
    const r = reservationRow(snap.db, u, l);
    const idReservation = reservationId(snap, u, l);
    const statut = ctx.body['statut'] as ReservationRow['statut'];

    // Adhérent : le backend ne lui permet que de supprimer sa réservation.
    if (snap.moi?.role !== 'admin') {
      if (r.statut === 'prete') {
        throw erreur(
          409,
          'Un exemplaire vous attend déjà : adressez-vous à la bibliothèque pour annuler cette réservation.',
        );
      }
      await client.delete(`/reservations/${idReservation}`);
      return ok(
        toReservation(requis(ctx.apres, 'état'), reservationRow(requis(ctx.apres, 'état'), u, l)),
      );
    }

    const misDeCote = () => {
      const x = snap.db.exemplaires.find((e) => e.id_livre === l && e.statut === 'reserve');
      return x ? exemplaireId(snap, x.code_barre) : null;
    };

    switch (statut) {
      case 'prete': {
        // L'exemplaire choisi par la règle du mock est celui passé à « reserve ».
        const choisi = requis(
          ctx.apres?.exemplaires.find(
            (x) =>
              x.id_livre === l &&
              x.statut === 'reserve' &&
              snap.db.exemplaires.find((y) => y.code_barre === x.code_barre)?.statut ===
                'disponible',
          ),
          'Aucun exemplaire disponible',
        );
        const idX = exemplaireId(snap, choisi.code_barre);
        await majStatutExemplaire(client, idX, 'reserve');
        try {
          await client.patch(`/reservations/${idReservation}`, { statut: 'prete' });
        } catch (e) {
          await majStatutExemplaire(client, idX, 'disponible');
          throw e;
        }
        break;
      }
      case 'annulee': {
        await client.patch(`/reservations/${idReservation}`, { statut: 'annulee' });
        const idX = r.statut === 'prete' ? misDeCote() : null;
        if (idX) await majStatutExemplaire(client, idX, 'disponible');
        break;
      }
      case 'honoree': {
        // L'adhérent récupère l'exemplaire mis de côté : un emprunt est créé.
        const x = requis(
          snap.db.exemplaires.find((e) => e.id_livre === l && e.statut === 'reserve'),
          'Aucun exemplaire mis de côté',
        );
        const debut = today();
        await preter(ctx, u, x.code_barre, debut, addDays(debut, DUREE_EMPRUNT_JOURS));
        break;
      }
      default:
        await client.patch(`/reservations/${idReservation}`, { statut });
    }
    const s = await ctx.relire();
    return ok(toReservation(s.db, reservationRow(s.db, u, l)));
  },
};

const amendes: Record<string, Ecriture> = {
  [`PATCH ${API_PATHS.amendes.payer}`]: async (ctx) => {
    await ctx.client.patch(`/amendes/${id(ctx)}`, { payee: true });
    const s = await ctx.relire();
    return ok(
      toAmende(
        s.db,
        requis(
          s.db.amendes.find((a) => a.id_amende === id(ctx)),
          'Amende introuvable',
        ),
      ),
    );
  },
};

// =============================================================================
//  PANIER ET COMMANDES
// =============================================================================

/** Panier actif de l'adhérent connecté (le snapshot en a toujours un, cf. assurerPanier). */
const monPanier = (ctx: EcritureContexte): PanierRow =>
  requis(
    panierActif(ctx.snap.db, requis(ctx.snap.moi, 'Utilisateur').id_utilisateur),
    'Panier introuvable',
  );

const reponsePanier = async (ctx: EcritureContexte, idPanier: number) => {
  const s = await ctx.relire();
  return toPanier(
    s.db,
    requis(
      s.db.paniers.find((p) => p.id_panier === idPanier),
      'Panier introuvable',
    ),
  );
};

/** Ligne telle que normalisée par le handler mock (quantité 1 pour une réservation). */
const ligneAttendue = (ctx: EcritureContexte, idLivre: number) =>
  requis(
    ctx.apres?.lignes_panier.find(
      (x) => x.id_livre === idLivre && x.id_panier === monPanier(ctx).id_panier,
    ),
    'Ligne introuvable',
  );

const panier: Record<string, Ecriture> = {
  [`POST ${API_PATHS.panier.lignes}`]: async (ctx) => {
    const p = monPanier(ctx);
    const l = ligneAttendue(ctx, Number(ctx.body['id_livre']));
    await ctx.client.post(`/paniers/${p.id_panier}/lignes`, {
      id_livre: l.id_livre,
      type_action: l.type_action,
      quantite: l.quantite,
    });
    return created(await reponsePanier(ctx, p.id_panier));
  },

  [`PATCH ${API_PATHS.panier.ligne}`]: async (ctx) => {
    const p = monPanier(ctx);
    const idLivre = id(ctx, 'id_livre');
    const avant = requis(
      ctx.snap.db.lignes_panier.find((x) => x.id_panier === p.id_panier && x.id_livre === idLivre),
      'Ce livre n’est pas dans votre panier',
    );
    const apres = ligneAttendue(ctx, idLivre);
    const idLigne = requis(
      ctx.snap.index.lignesPanier.get(cleLignePanier(p.id_panier, idLivre)),
      'Ligne',
    );
    if (apres.type_action !== avant.type_action) {
      // Le backend ne change pas le type d'une ligne : on la remplace.
      await ctx.client.delete(`/paniers/${p.id_panier}/lignes/${idLigne}`);
      await ctx.client.post(`/paniers/${p.id_panier}/lignes`, {
        id_livre: idLivre,
        type_action: apres.type_action,
        quantite: apres.quantite,
      });
    } else if (apres.quantite !== avant.quantite) {
      await ctx.client.patch(`/paniers/${p.id_panier}/lignes/${idLigne}`, {
        quantite: apres.quantite,
      });
    }
    return ok(await reponsePanier(ctx, p.id_panier));
  },

  [`DELETE ${API_PATHS.panier.ligne}`]: async (ctx) => {
    const p = monPanier(ctx);
    const idLigne = requis(
      ctx.snap.index.lignesPanier.get(cleLignePanier(p.id_panier, id(ctx, 'id_livre'))),
      'Ce livre n’est pas dans votre panier',
    );
    await ctx.client.delete(`/paniers/${p.id_panier}/lignes/${idLigne}`);
    return ok(await reponsePanier(ctx, p.id_panier));
  },

  [`POST ${API_PATHS.panier.valider}`]: async (ctx) => {
    const p = monPanier(ctx);
    const res = await ctx.client.post<PanierValideBackend>(`/paniers/${p.id_panier}/valider`);
    const s = await ctx.relire();
    const commande =
      res.commande && s.db.commandes.find((c) => c.id_commande === res.commande?.id_commande);
    return ok({
      panier: toPanier(
        s.db,
        requis(
          s.db.paniers.find((x) => x.id_panier === p.id_panier),
          'Panier',
        ),
      ),
      commande: commande ? toCommande(s.db, commande) : null,
      reservations: res.reservations.map((r) =>
        toReservation(s.db, reservationRow(s.db, r.id_utilisateur, r.id_livre)),
      ),
    });
  },
};

const commandes: Record<string, Ecriture> = {
  [`PATCH ${API_PATHS.commandes.statut}`]: async (ctx) => {
    await ctx.client.patch<CommandeBackend>(`/commandes/${id(ctx)}`, {
      statut: ctx.body['statut'],
    });
    const s = await ctx.relire();
    return ok(
      toCommande(
        s.db,
        requis(
          s.db.commandes.find((c) => c.id_commande === id(ctx)),
          'Commande',
        ),
      ),
    );
  },
};

// =============================================================================
//  UTILISATEURS
// =============================================================================
const corpsProfil = (b: Body) => ({
  nom_fr: str(b, 'nom'),
  nom_ar: strOuNull(b, 'nom_ar'),
  prenom_fr: str(b, 'prenom'),
  prenom_ar: strOuNull(b, 'prenom_ar'),
  telephone: strOuNull(b, 'telephone'),
});

/**
 * Profil de l'adhérent connecté : mot de passe (si fourni) puis fiche et photo.
 * Ne lit que le compte : pas besoin du snapshot complet, donc enregistrer est rapide.
 */
export async function modifierProfil(client: BackendClient, body: Body): Promise<MockResponse> {
  const nouveau = str(body, 'mot_de_passe');
  // Le mot de passe d'abord : s'il est refusé, rien n'est modifié.
  if (nouveau) {
    const actuel =
      typeof body['mot_de_passe_actuel'] === 'string' ? body['mot_de_passe_actuel'] : '';
    if (!actuel)
      throw erreur(400, 'Saisissez votre mot de passe actuel pour en choisir un nouveau.');
    await client.post('/compte/changer-mot-de-passe', {
      current_password: actuel,
      new_password: nouveau,
    });
  }
  const u = await client.patch<UtilisateurBackend>('/compte/moi', corpsProfil(body));
  enregistrerPhoto(u.id_utilisateur, strOuNull(body, 'photo_profil'));
  return ok(versUtilisateur(u));
}

/**
 * Modification d'un compte par l'administrateur. Ne lit que ce compte (pas le snapshot complet),
 * ce qui évite de recharger tout le fonds à chaque enregistrement.
 */
export async function modifierUtilisateurAdmin(client: BackendClient, idU: number, body: Body): Promise<MockResponse> {
  const actuel = await client.get<UtilisateurBackend>(`/admin/utilisateurs/${idU}`);
  if (str(body, 'email').toLowerCase() !== actuel.email.toLowerCase()) {
    throw erreur(400, 'L’adresse e-mail d’un compte ne peut pas être modifiée.');
  }
  const corps: Record<string, unknown> = corpsProfil(body);
  if (body['role'] !== actuel.role) corps['role'] = body['role'];
  const u = await client.patch<UtilisateurBackend>(`/admin/utilisateurs/${idU}`, corps);
  enregistrerPhoto(idU, strOuNull(body, 'photo_profil'));
  return ok(versUtilisateur(u));
}

const utilisateurs: Record<string, Ecriture> = {
  /** Le backend génère un mot de passe temporaire, à changer à la première connexion. */
  [`POST ${API_PATHS.utilisateurs.liste}`]: async (ctx) => {
    const corps = { ...corpsProfil(ctx.body), email: str(ctx.body, 'email').toLowerCase() };
    const res = await ctx.client.post<CompteTemporaireBackend>(
      ctx.body['role'] === 'admin' ? '/auth/inscription/admin' : '/admin/utilisateurs',
      corps,
    );
    enregistrerPhoto(res.utilisateur.id_utilisateur, strOuNull(ctx.body, 'photo_profil'));
    return created({
      ...versUtilisateur(res.utilisateur),
      mot_de_passe_temporaire: res.mot_de_passe_temporaire,
    });
  },

  [`PUT ${API_PATHS.utilisateurs.detail}`]: (ctx) => modifierUtilisateurAdmin(ctx.client, id(ctx), ctx.body),

  [`PATCH ${API_PATHS.utilisateurs.activer}`]: async (ctx) =>
    ok(
      versUtilisateur(
        await ctx.client.patch<UtilisateurBackend>(`/admin/utilisateurs/${id(ctx)}`, {
          actif: true,
        }),
      ),
    ),

  [`PATCH ${API_PATHS.utilisateurs.desactiver}`]: async (ctx) =>
    ok(
      versUtilisateur(
        await ctx.client.patch<UtilisateurBackend>(`/admin/utilisateurs/${id(ctx)}`, {
          actif: false,
        }),
      ),
    ),

  [`PUT ${API_PATHS.utilisateurs.moi}`]: (ctx) => modifierProfil(ctx.client, ctx.body),
};

/** Toutes les écritures, par « MÉTHODE chemin-du-contrat ». */
export const ECRITURES: Record<string, Ecriture> = {
  ...livres,
  ...referentiels,
  ...exemplaires,
  ...emprunts,
  ...reservations,
  ...amendes,
  ...panier,
  ...commandes,
  ...utilisateurs,
};

/**
 * Routes non rejouées par le mock avant l'appel : la création de compte du mock
 * exige un mot de passe, que le backend génère lui-même.
 */
export const SANS_VALIDATION_MOCK = new Set([`POST ${API_PATHS.utilisateurs.liste}`]);

/** Crée le panier actif de l'adhérent s'il n'en a pas (le contrat le crée au premier accès). */
export async function assurerPanier(
  client: BackendClient,
  snap: Snapshot,
  relire: () => Promise<Snapshot>,
): Promise<Snapshot> {
  const moi = snap.moi;
  // Mot de passe temporaire : le backend refuse tout (403) ; le mock répond un panier vide.
  if (moi?.role !== 'adherent' || snap.motDePasseTemporaire) return snap;
  if (panierActif(snap.db, moi.id_utilisateur)) return snap;
  await client.post<PanierBackend>('/paniers');
  return relire();
}
