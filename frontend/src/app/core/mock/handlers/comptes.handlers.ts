/** Authentification, utilisateurs et statistiques. */
import { API_PATHS } from '../../api/api-endpoints';
import {
  DashboardStats,
  ROLES,
  STATUTS_EXEMPLAIRE,
  StatutExemplaire,
  TokenResponse,
} from '../../models';
import { creerToken, requireAdmin, requireUser } from '../mock-auth';
import { MockDb, UtilisateurRow } from '../mock-db.model';
import { livreRow, toLivreResume, toUtilisateur } from '../mock-mappers';
import { badRequest, conflict, created, MockHttpError, notFound, ok, route } from '../mock-router';
import {
  asBody,
  Body,
  matchesSearch,
  nextId,
  optionalString,
  paginate,
  pathId,
  qBool,
  qString,
  requiredEmail,
  requiredEnum,
  requiredString,
  sortBy,
  today,
} from '../mock-utils';

const MOT_DE_PASSE_MIN = 8;

function lireMotDePasse(b: Body): string {
  const mdp = requiredString(b, 'mot_de_passe', 'mot de passe');
  if (mdp.length < MOT_DE_PASSE_MIN) {
    throw badRequest(`Le mot de passe doit contenir au moins ${MOT_DE_PASSE_MIN} caractères`);
  }
  return mdp;
}

function verifierEmailLibre(db: MockDb, email: string, idActuel?: number): void {
  if (
    db.utilisateurs.some((u) => u.email.toLowerCase() === email && u.id_utilisateur !== idActuel)
  ) {
    throw conflict('Un compte existe déjà avec cette adresse e-mail');
  }
}

/** Crée une ligne utilisateur (inscription ou création par un admin). */
function creerUtilisateur(db: MockDb, b: Body, role: UtilisateurRow['role']): UtilisateurRow {
  const email = requiredEmail(b);
  verifierEmailLibre(db, email);
  const user: UtilisateurRow = {
    id_utilisateur: nextId(db.utilisateurs, (u) => u.id_utilisateur),
    nom: requiredString(b, 'nom', 'nom'),
    nom_ar: optionalString(b, 'nom_ar', 'nom arabe'),
    prenom: requiredString(b, 'prenom', 'prénom'),
    prenom_ar: optionalString(b, 'prenom_ar', 'prénom arabe'),
    email,
    mot_de_passe: lireMotDePasse(b),
    role,
    photo_profil: optionalString(b, 'photo_profil', 'photo'),
    telephone: optionalString(b, 'telephone', 'téléphone'),
    date_inscription: today(),
    actif: true,
  };
  db.utilisateurs.push(user);
  return user;
}

const reponseToken = (user: UtilisateurRow): TokenResponse => ({
  access_token: creerToken(user),
  token_type: 'bearer',
  utilisateur: toUtilisateur(user),
});

const trouverUtilisateur = (db: MockDb, id: number) => {
  const u = db.utilisateurs.find((x) => x.id_utilisateur === id);
  if (!u) throw notFound('Utilisateur introuvable');
  return u;
};

// =============================================================================
//  AUTH
// =============================================================================
const authRoutes = [
  route('POST', API_PATHS.auth.login, ({ db, body }) => {
    const b = asBody(body);
    const email = requiredString(b, 'email', 'e-mail').toLowerCase();
    const mdp = requiredString(b, 'mot_de_passe', 'mot de passe');
    const user = db.utilisateurs.find((u) => u.email.toLowerCase() === email);
    if (!user || user.mot_de_passe !== mdp) {
      throw new MockHttpError(401, 'E-mail ou mot de passe incorrect');
    }
    if (!user.actif)
      throw new MockHttpError(403, 'Ce compte a été désactivé. Contactez la bibliothèque.');
    return ok(reponseToken(user));
  }),

  // L'inscription publique crée toujours un adhérent.
  route('POST', API_PATHS.auth.register, ({ db, body }) =>
    created(reponseToken(creerUtilisateur(db, asBody(body), 'adherent'))),
  ),

  route('GET', API_PATHS.auth.me, (ctx) => ok(toUtilisateur(requireUser(ctx)))),
];

// =============================================================================
//  UTILISATEURS (règle 11 : jamais supprimés, seulement désactivés)
// =============================================================================
const TRIS_UTILISATEUR: Record<string, (u: UtilisateurRow) => string | number> = {
  nom: (u) => `${u.nom} ${u.prenom}`,
  email: (u) => u.email,
  date_inscription: (u) => u.date_inscription,
  id_utilisateur: (u) => u.id_utilisateur,
};

function changerActivation(actif: boolean) {
  return route(
    'PATCH',
    actif ? API_PATHS.utilisateurs.activer : API_PATHS.utilisateurs.desactiver,
    (ctx) => {
      const admin = requireAdmin(ctx);
      const u = trouverUtilisateur(ctx.db, pathId(ctx.params));
      if (!actif && u.id_utilisateur === admin.id_utilisateur) {
        throw conflict('Vous ne pouvez pas désactiver votre propre compte');
      }
      u.actif = actif;
      return ok(toUtilisateur(u));
    },
  );
}

const utilisateursRoutes = [
  route('GET', API_PATHS.utilisateurs.liste, (ctx) => {
    requireAdmin(ctx);
    const { db, query } = ctx;
    const q = qString(query, 'q');
    const role = qString(query, 'role');
    const actif = qBool(query, 'actif');
    const items = db.utilisateurs.filter(
      (u) =>
        matchesSearch(q, u.nom, u.prenom, `${u.prenom} ${u.nom}`, u.email) &&
        (role === null || u.role === role) &&
        (actif === null || u.actif === actif),
    );
    return ok(
      paginate(
        sortBy(items, qString(query, 'tri'), TRIS_UTILISATEUR, 'nom').map(toUtilisateur),
        query,
      ),
    );
  }),

  route('GET', API_PATHS.utilisateurs.detail, (ctx) => {
    requireAdmin(ctx);
    return ok(toUtilisateur(trouverUtilisateur(ctx.db, pathId(ctx.params))));
  }),

  route('POST', API_PATHS.utilisateurs.liste, (ctx) => {
    requireAdmin(ctx);
    const b = asBody(ctx.body);
    return created(
      toUtilisateur(creerUtilisateur(ctx.db, b, requiredEnum(b, 'role', 'rôle', ROLES))),
    );
  }),

  route('PUT', API_PATHS.utilisateurs.detail, (ctx) => {
    requireAdmin(ctx);
    const u = trouverUtilisateur(ctx.db, pathId(ctx.params));
    const b = asBody(ctx.body);
    const email = requiredEmail(b);
    verifierEmailLibre(ctx.db, email, u.id_utilisateur);
    Object.assign(u, {
      nom: requiredString(b, 'nom', 'nom'),
      nom_ar: optionalString(b, 'nom_ar', 'nom arabe'),
      prenom: requiredString(b, 'prenom', 'prénom'),
      prenom_ar: optionalString(b, 'prenom_ar', 'prénom arabe'),
      email,
      role: requiredEnum(b, 'role', 'rôle', ROLES),
      telephone: optionalString(b, 'telephone', 'téléphone'),
      photo_profil: optionalString(b, 'photo_profil', 'photo'),
    });
    return ok(toUtilisateur(u));
  }),

  // Profil de l'utilisateur connecté (tous rôles)
  route('PUT', API_PATHS.utilisateurs.moi, (ctx) => {
    const u = requireUser(ctx);
    const b = asBody(ctx.body);
    Object.assign(u, {
      nom: requiredString(b, 'nom', 'nom'),
      nom_ar: optionalString(b, 'nom_ar', 'nom arabe'),
      prenom: requiredString(b, 'prenom', 'prénom'),
      prenom_ar: optionalString(b, 'prenom_ar', 'prénom arabe'),
      telephone: optionalString(b, 'telephone', 'téléphone'),
      photo_profil: optionalString(b, 'photo_profil', 'photo'),
    });
    if (optionalString(b, 'mot_de_passe', 'mot de passe') !== null)
      u.mot_de_passe = lireMotDePasse(b);
    return ok(toUtilisateur(u));
  }),

  changerActivation(true),
  changerActivation(false),
];

// =============================================================================
//  STATISTIQUES
// =============================================================================
const statsRoutes = [
  route('GET', API_PATHS.stats.dashboard, (ctx) => {
    requireAdmin(ctx);
    const { db } = ctx;
    const jour = today();
    const ouverts = db.emprunts.filter((e) => e.date_retour_effective === null);
    const impayees = db.amendes.filter((a) => !a.payee);
    const moisCourant = jour.slice(0, 7);
    const ventesMois = db.commandes.filter(
      (c) => c.date_commande.startsWith(moisCourant) && c.statut !== 'annulee',
    );

    const parStatut = Object.fromEntries(STATUTS_EXEMPLAIRE.map((s) => [s, 0])) as Record<
      StatutExemplaire,
      number
    >;
    db.exemplaires.forEach((x) => parStatut[x.statut]++);

    // Top 5 des livres les plus empruntés
    const livreDe = new Map(db.exemplaires.map((x) => [x.code_barre, x.id_livre]));
    const compte = new Map<number, number>();
    db.emprunts.forEach((e) => {
      const id = livreDe.get(e.code_barre);
      if (id !== undefined) compte.set(id, (compte.get(id) ?? 0) + 1);
    });
    const top = [...compte.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

    // Emprunts des 12 derniers mois
    const [annee, numMois] = moisCourant.split('-').map(Number);
    const mois = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(annee, numMois - 1 - (11 - i), 1);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    });

    const stats: DashboardStats = {
      nb_livres: db.livres.length,
      nb_exemplaires: db.exemplaires.length,
      nb_adherents_actifs: db.utilisateurs.filter((u) => u.role === 'adherent' && u.actif).length,
      exemplaires_par_statut: parStatut,
      emprunts_en_cours: ouverts.length,
      emprunts_en_retard: ouverts.filter((e) => e.date_retour_prevue < jour).length,
      amendes_impayees: {
        nombre: impayees.length,
        montant: impayees.reduce((s, a) => s + a.montant, 0),
      },
      ventes_du_mois: {
        nb_commandes: ventesMois.length,
        montant: ventesMois.reduce((s, c) => s + c.montant_total, 0),
      },
      top_livres: top.map(([id, nb]) => ({
        livre: toLivreResume(db, livreRow(db, id)),
        nb_emprunts: nb,
      })),
      emprunts_par_mois: mois.map((m) => ({
        mois: m,
        nb_emprunts: db.emprunts.filter((e) => e.date_emprunt.startsWith(m)).length,
      })),
    };
    return ok(stats);
  }),
];

export const comptesRoutes = [...authRoutes, ...utilisateursRoutes, ...statsRoutes];
