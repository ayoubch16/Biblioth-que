/**
 * Image du vrai backend au format de la base du mock (MockDb).
 *
 * Le backend ne propose ni pagination au format du contrat, ni filtres, ni
 * statistiques, ni réponses enrichies : l'adaptateur lit donc les tables qui
 * lui sont accessibles, les convertit en lignes « MockDb », et réutilise les
 * handlers de lecture du mock (filtres, tri, pagination, jointures, stats).
 */
import { Utilisateur } from '../models';
import { today } from '../mock/mock-utils';
import {
  AmendeRow,
  CommandeRow,
  EmpruntRow,
  ExemplaireRow,
  LigneCommandeRow,
  LignePanierRow,
  LivreRow,
  MockDb,
  PanierRow,
  ReservationRow,
  UtilisateurRow,
} from '../mock/mock-db.model';
import { BackendClient, BackendError } from './backend-client';
import {
  AuteurBackend,
  CategorieBackend,
  CommandeBackend,
  EditeurBackend,
  EmpruntBackend,
  ExemplaireBackend,
  LivreBackend,
  PanierBackend,
  ReservationBackend,
  UtilisateurBackend,
} from './backend-types';
import { photoLocale } from './photos';

/** Correspondances entre les clés du contrat et les ids du backend. */
export interface IndexBackend {
  /** code-barres → id_exemplaire */
  exemplaires: Map<string, number>;
  /** "id_utilisateur:id_livre" → id_reservation */
  reservations: Map<string, number>;
  /** "id_panier:id_livre" → id_ligne_panier */
  lignesPanier: Map<string, number>;
  /** id_utilisateur → rôle exact côté backend (super_admin compris) */
  roles: Map<number, UtilisateurBackend['role']>;
}

export interface Snapshot {
  db: MockDb;
  index: IndexBackend;
  /** Utilisateur connecté, null pour un visiteur. */
  moi: UtilisateurRow | null;
  /** Mot de passe temporaire : le backend refuse tout sauf le profil (403). */
  motDePasseTemporaire: boolean;
}

export const cleReservation = (idUtilisateur: number, idLivre: number) =>
  `${idUtilisateur}:${idLivre}`;
export const cleLignePanier = (idPanier: number, idLivre: number) => `${idPanier}:${idLivre}`;

export const nombre = (v: string | number | null): number | null => (v === null ? null : Number(v));
const jour = (iso: string) => iso.slice(0, 10);
const norm = (s: string | null | undefined) => (s ?? '').trim().toLowerCase();

// --- Utilisateurs ---------------------------------------------------------------

/** Le contrat ne connaît que « admin » et « adherent » : super_admin est un admin. */
export const versRole = (role: UtilisateurBackend['role']) =>
  role === 'adherent' ? ('adherent' as const) : ('admin' as const);

/** Utilisateur du contrat (réponses /auth/*, /utilisateurs). */
export function versUtilisateur(u: UtilisateurBackend): Utilisateur {
  return {
    id_utilisateur: u.id_utilisateur,
    nom: u.nom_fr,
    nom_ar: u.nom_ar,
    prenom: u.prenom_fr,
    prenom_ar: u.prenom_ar,
    email: u.email,
    role: versRole(u.role),
    photo_profil: photoLocale(u.id_utilisateur) ?? u.pic_profile,
    telephone: u.telephone,
    date_inscription: jour(u.date_inscription),
    actif: u.actif,
    doit_changer_mot_de_passe: u.doit_changer_mot_de_passe,
  };
}

const versUtilisateurRow = (u: UtilisateurBackend): UtilisateurRow => ({
  ...versUtilisateur(u),
  mot_de_passe: '', // jamais connu du frontend
});

/** Compte référencé (emprunt, commande…) mais non visible par l'utilisateur connecté. */
const utilisateurInconnu = (id: number): UtilisateurRow => ({
  id_utilisateur: id,
  nom: `#${id}`,
  prenom: 'Compte',
  email: '',
  mot_de_passe: '',
  role: 'admin',
  photo_profil: null,
  telephone: null,
  date_inscription: today(),
  actif: true,
});

// --- Référentiels ---------------------------------------------------------------

/**
 * Le livre du backend décrit ses auteurs, son éditeur et sa catégorie sans leurs ids :
 * on les retrouve par leurs champs. Pour un visiteur (référentiels non lisibles),
 * les référentiels sont reconstitués à partir des livres, avec des ids locaux.
 */
function referentiels(livres: LivreBackend[], lus: Referentiels | null): Referentiels {
  if (lus) return lus;
  const categories = new Map<string, CategorieBackend>();
  const editeurs = new Map<string, EditeurBackend>();
  const auteurs = new Map<string, AuteurBackend>();
  const tries = [...livres].sort((a, b) => a.id_livre - b.id_livre);
  for (const l of tries) {
    if (l.categorie && !categories.has(cleCategorie(l.categorie))) {
      categories.set(cleCategorie(l.categorie), {
        id_categorie: categories.size + 1,
        ...l.categorie,
      });
    }
    if (l.editeur && !editeurs.has(cleEditeur(l.editeur))) {
      editeurs.set(cleEditeur(l.editeur), { id_editeur: editeurs.size + 1, ...l.editeur });
    }
    for (const a of l.auteurs) {
      if (!auteurs.has(cleAuteur(a)))
        auteurs.set(cleAuteur(a), { id_auteur: auteurs.size + 1, ...a });
    }
  }
  return {
    categories: [...categories.values()],
    editeurs: [...editeurs.values()],
    auteurs: [...auteurs.values()],
  };
}

interface Referentiels {
  categories: CategorieBackend[];
  editeurs: EditeurBackend[];
  auteurs: AuteurBackend[];
}

const cleCategorie = (c: { nom_fr: string }) => norm(c.nom_fr);
const cleEditeur = (e: { nom_fr: string; pays: string | null }) => `${norm(e.nom_fr)}|${norm(e.pays)}`;
const cleAuteur = (a: { nom_fr: string; prenom_fr: string | null; nationalite: string | null }) =>
  `${norm(a.nom_fr)}|${norm(a.prenom_fr)}|${norm(a.nationalite)}`;

function indexer<T>(rows: T[], cle: (r: T) => string, id: (r: T) => number): Map<string, number> {
  const m = new Map<string, number>();
  for (const r of rows) if (!m.has(cle(r))) m.set(cle(r), id(r));
  return m;
}

// --- Chargement -------------------------------------------------------------------

/** Liste protégée : vide si le compte n'y a pas accès (403), les autres erreurs remontent. */
async function siAutorise<T>(lecture: Promise<T[]>): Promise<T[]> {
  try {
    return await lecture;
  } catch (e) {
    if (e instanceof BackendError && e.status === 403) return [];
    throw e;
  }
}

export async function chargerSnapshot(client: BackendClient, connecte: boolean): Promise<Snapshot> {
  // Le catalogue est public : il part en même temps que la lecture du compte, sans l'attendre.
  const livresEnVol = client.toutesLesPages<LivreBackend>('/catalogue/livres', false);
  livresEnVol.catch(() => undefined);
  const moiBrut = connecte ? await client.get<UtilisateurBackend>('/compte/moi') : null;
  // Un compte au mot de passe temporaire n'a accès à rien d'autre qu'à son profil.
  const lecteur = moiBrut !== null && !moiBrut.doit_changer_mot_de_passe;
  const staff = lecteur && moiBrut.role !== 'adherent';
  const vide = <T>() => Promise.resolve([] as T[]);

  const [
    livres,
    categories,
    editeurs,
    auteurs,
    exemplaires,
    emprunts,
    reservations,
    paniers,
    commandes,
    comptes,
  ] = await Promise.all([
    livresEnVol,
    lecteur ? siAutorise(client.get<CategorieBackend[]>('/categories')) : vide<CategorieBackend>(),
    lecteur ? siAutorise(client.get<EditeurBackend[]>('/editeurs')) : vide<EditeurBackend>(),
    lecteur ? siAutorise(client.get<AuteurBackend[]>('/auteurs')) : vide<AuteurBackend>(),
    lecteur
      ? siAutorise(client.get<ExemplaireBackend[]>('/exemplaires'))
      : vide<ExemplaireBackend>(),
    lecteur ? siAutorise(client.get<EmpruntBackend[]>('/emprunts')) : vide<EmpruntBackend>(),
    lecteur
      ? siAutorise(client.get<ReservationBackend[]>('/reservations'))
      : vide<ReservationBackend>(),
    lecteur ? siAutorise(client.get<PanierBackend[]>('/paniers')) : vide<PanierBackend>(),
    lecteur ? siAutorise(client.get<CommandeBackend[]>('/commandes')) : vide<CommandeBackend>(),
    staff
      ? siAutorise(client.toutesLesPages<UtilisateurBackend>('/admin/utilisateurs'))
      : vide<UtilisateurBackend>(),
  ]);

  const refs = referentiels(livres, lecteur ? { categories, editeurs, auteurs } : null);
  const idCategorie = indexer(refs.categories, cleCategorie, (c) => c.id_categorie);
  const idEditeur = indexer(refs.editeurs, cleEditeur, (e) => e.id_editeur);
  const idAuteur = indexer(refs.auteurs, cleAuteur, (a) => a.id_auteur);

  const index: IndexBackend = {
    exemplaires: new Map(exemplaires.map((x) => [x.code_barre, x.id_exemplaire])),
    reservations: new Map(),
    lignesPanier: new Map(),
    roles: new Map(),
  };
  const codeDe = new Map(exemplaires.map((x) => [x.id_exemplaire, x.code_barre]));

  // Utilisateurs : ceux que le compte peut voir, lui-même compris.
  const utilisateurs = new Map<number, UtilisateurRow>();
  for (const u of [...comptes, ...(moiBrut ? [moiBrut] : [])]) {
    utilisateurs.set(u.id_utilisateur, versUtilisateurRow(u));
    index.roles.set(u.id_utilisateur, u.role);
  }

  const livresRows: LivreRow[] = livres.map((l) => ({
    id_livre: l.id_livre,
    isbn: l.isbn,
    titre: l.titre_fr,
    titre_ar: l.titre_ar,
    description: l.description_fr,
    description_ar: l.description_ar,
    quantite_totale: l.quantite_totale,
    annee_publication: l.annee_publication,
    prix_vente: nombre(l.prix_vente),
    stock_vente: l.stock_vente,
    id_editeur: l.editeur ? (idEditeur.get(cleEditeur(l.editeur)) ?? null) : null,
    id_categorie: l.categorie ? (idCategorie.get(cleCategorie(l.categorie)) ?? null) : null,
    auteurs: l.auteurs.map((a) => idAuteur.get(cleAuteur(a))).filter((id) => id !== undefined),
  }));

  const exemplairesRows: ExemplaireRow[] = exemplaires.map((x) => ({
    code_barre: x.code_barre,
    etat: x.etat,
    statut: x.statut,
    id_livre: x.id_livre,
  }));

  const empruntsRows: EmpruntRow[] = [];
  const amendesRows: AmendeRow[] = [];
  for (const e of emprunts) {
    const code = codeDe.get(e.id_exemplaire);
    if (code === undefined) continue;
    empruntsRows.push({
      id_emprunt: e.id_emprunt,
      date_emprunt: jour(e.date_emprunt),
      date_retour_prevue: jour(e.date_retour_prevue),
      date_retour_effective: e.date_retour_effective && jour(e.date_retour_effective),
      id_utilisateur: e.id_utilisateur,
      code_barre: code,
    });
    for (const a of e.amendes) {
      amendesRows.push({
        id_amende: a.id_amende,
        montant: Number(a.montant),
        payee: a.payee,
        id_emprunt: e.id_emprunt,
      });
    }
  }

  // Le contrat identifie une réservation par (utilisateur, livre) : on garde la
  // réservation en cours s'il y en a une, sinon la plus récente.
  const reservationsRows: ReservationRow[] = [];
  const parCle = new Map<string, ReservationBackend>();
  const active = (r: ReservationBackend) => r.statut === 'en_attente' || r.statut === 'prete';
  for (const r of [...reservations].sort((a, b) => a.id_reservation - b.id_reservation)) {
    const cle = cleReservation(r.id_utilisateur, r.id_livre);
    const deja = parCle.get(cle);
    if (!deja || active(r) || !active(deja)) parCle.set(cle, r);
  }
  for (const [cle, r] of parCle) {
    index.reservations.set(cle, r.id_reservation);
    reservationsRows.push({
      id_utilisateur: r.id_utilisateur,
      id_livre: r.id_livre,
      date_reservation: jour(r.date_reservation),
      statut: r.statut,
    });
  }

  const paniersRows: PanierRow[] = [];
  const lignesPanierRows: LignePanierRow[] = [];
  for (const p of paniers) {
    // « abandonne » n'existe pas dans le contrat : un tel panier n'est plus utilisable.
    if (p.statut === 'abandonne') continue;
    paniersRows.push({
      id_panier: p.id_panier,
      statut: p.statut,
      date_creation: jour(p.date_creation),
      id_utilisateur: p.id_utilisateur,
    });
    for (const l of p.lignes) {
      index.lignesPanier.set(cleLignePanier(p.id_panier, l.id_livre), l.id_ligne_panier);
      lignesPanierRows.push({
        id_panier: p.id_panier,
        id_livre: l.id_livre,
        type_action: l.type_action,
        quantite: l.quantite,
      });
    }
  }

  const commandesRows: CommandeRow[] = [];
  const lignesCommandeRows: LigneCommandeRow[] = [];
  for (const c of commandes) {
    commandesRows.push({
      id_commande: c.id_commande,
      date_commande: c.date_commande.slice(0, 19),
      statut: c.statut,
      montant_total: Number(c.montant_total),
      id_utilisateur: c.id_utilisateur,
    });
    for (const l of c.lignes) {
      lignesCommandeRows.push({
        id_commande: c.id_commande,
        id_livre: l.id_livre,
        quantite: l.quantite,
        prix_unitaire: Number(l.prix_unitaire),
      });
    }
  }

  // Comptes référencés mais invisibles (ex. un admin vu par un autre admin).
  const references = [
    ...empruntsRows.map((e) => e.id_utilisateur),
    ...reservationsRows.map((r) => r.id_utilisateur),
    ...paniersRows.map((p) => p.id_utilisateur),
    ...commandesRows.map((c) => c.id_utilisateur),
  ];
  for (const id of references) {
    if (!utilisateurs.has(id)) utilisateurs.set(id, utilisateurInconnu(id));
  }

  const db: MockDb = {
    _meta: {
      date_reference: today(),
      exemplaires_inconnus: !lecteur,
      // Visiteur : la disponibilité vient du catalogue public du backend.
      disponibilites_publiques: lecteur
        ? undefined
        : Object.fromEntries(livres.map((l) => [l.id_livre, l.nb_exemplaires_disponibles ?? null])),
    },
    utilisateurs: [...utilisateurs.values()],
    categories: refs.categories.map(versCategorie),
    editeurs: refs.editeurs.map(versEditeur),
    auteurs: refs.auteurs.map(versAuteur),
    livres: livresRows,
    exemplaires: exemplairesRows,
    emprunts: empruntsRows,
    amendes: amendesRows,
    reservations: reservationsRows,
    paniers: paniersRows,
    lignes_panier: lignesPanierRows,
    commandes: commandesRows,
    lignes_commande: lignesCommandeRows,
  };
  const moi = moiBrut ? (utilisateurs.get(moiBrut.id_utilisateur) ?? null) : null;
  return { db, index, moi, motDePasseTemporaire: moiBrut?.doit_changer_mot_de_passe === true };
}

// Référentiels du backend (noms bilingues _fr/_ar) → contrat (nom, nom_ar…).
export const versCategorie = (c: CategorieBackend) => ({
  id_categorie: c.id_categorie,
  nom: c.nom_fr,
  nom_ar: c.nom_ar,
});
export const versEditeur = (e: EditeurBackend) => ({
  id_editeur: e.id_editeur,
  nom: e.nom_fr,
  nom_ar: e.nom_ar,
  pays: e.pays,
});
export const versAuteur = (a: AuteurBackend) => ({
  id_auteur: a.id_auteur,
  nom: a.nom_fr,
  nom_ar: a.nom_ar,
  prenom: a.prenom_fr ?? '',
  prenom_ar: a.prenom_ar,
  nationalite: a.nationalite,
});
