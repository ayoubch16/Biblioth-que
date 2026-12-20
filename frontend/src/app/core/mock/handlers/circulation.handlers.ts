/** Exemplaires, emprunts, réservations et amendes. */
import { API_PATHS } from '../../api/api-endpoints';
import { ETATS_EXEMPLAIRE, STATUTS_EXEMPLAIRE, STATUTS_RESERVATION } from '../../models';
import { requireAdherent, requireAdmin, requireUser } from '../mock-auth';
import { ExemplaireRow, MockDb } from '../mock-db.model';
import { toAmende, toEmprunt, toExemplaire, toReservation } from '../mock-mappers';
import {
  changerStatutReservation,
  creerEmprunt,
  creerReservation,
  empruntOuvert,
  enregistrerRetour,
} from '../mock-rules';
import { badRequest, conflict, created, forbidden, notFound, ok, route } from '../mock-router';
import {
  asBody,
  matchesSearch,
  optionalDate,
  optionalEnum,
  paginate,
  pathId,
  qBool,
  qInt,
  qString,
  requiredEnum,
  requiredNumber,
  requiredString,
} from '../mock-utils';

const parDateDesc =
  <T>(date: (x: T) => string) =>
  (a: T, b: T) =>
    date(b).localeCompare(date(a));

// =============================================================================
//  EXEMPLAIRES (admin)
// =============================================================================
const trouverExemplaire = (db: MockDb, code: string) => {
  const x = db.exemplaires.find((e) => e.code_barre === code);
  if (!x) throw notFound(`Aucun exemplaire avec le code-barres « ${code} »`);
  return x;
};

/** Met à jour le compteur dénormalisé quantite_totale du livre. */
const majQuantite = (db: MockDb, idLivre: number) => {
  const livre = db.livres.find((l) => l.id_livre === idLivre);
  if (livre) livre.quantite_totale = db.exemplaires.filter((x) => x.id_livre === idLivre).length;
};

const exemplairesRoutes = [
  route('GET', API_PATHS.exemplaires.liste, (ctx) => {
    requireAdmin(ctx);
    const { db, query } = ctx;
    const livre = qInt(query, 'livre');
    const statut = qString(query, 'statut');
    const etat = qString(query, 'etat');
    const q = qString(query, 'q');
    const items = db.exemplaires
      .filter(
        (x) =>
          (livre === null || x.id_livre === livre) &&
          (statut === null || x.statut === statut) &&
          (etat === null || x.etat === etat),
      )
      .map((x) => toExemplaire(db, x))
      .filter((x) => matchesSearch(q, x.code_barre, x.livre.titre))
      .sort((a, b) => a.code_barre.localeCompare(b.code_barre));
    return ok(paginate(items, query));
  }),

  route('GET', API_PATHS.exemplaires.detail, (ctx) => {
    requireAdmin(ctx);
    return ok(toExemplaire(ctx.db, trouverExemplaire(ctx.db, ctx.params['code_barre'])));
  }),

  route('POST', API_PATHS.exemplaires.liste, (ctx) => {
    requireAdmin(ctx);
    const { db } = ctx;
    const b = asBody(ctx.body);
    const code = requiredString(b, 'code_barre', 'code-barres').toUpperCase();
    if (db.exemplaires.some((x) => x.code_barre === code)) {
      throw conflict(`Le code-barres « ${code} » existe déjà`);
    }
    const idLivre = requiredNumber(b, 'id_livre', 'livre', { entier: true });
    if (!db.livres.some((l) => l.id_livre === idLivre)) throw badRequest('Livre inexistant');
    const statut = optionalEnum(b, 'statut', 'statut', STATUTS_EXEMPLAIRE) ?? 'disponible';
    if (statut === 'emprunte')
      throw badRequest('Un nouvel exemplaire ne peut pas être « emprunté »');

    const x: ExemplaireRow = {
      code_barre: code,
      etat: requiredEnum(b, 'etat', 'état', ETATS_EXEMPLAIRE),
      statut,
      id_livre: idLivre,
    };
    db.exemplaires.push(x);
    majQuantite(db, idLivre);
    return created(toExemplaire(db, x));
  }),

  route('PATCH', API_PATHS.exemplaires.detail, (ctx) => {
    requireAdmin(ctx);
    const { db } = ctx;
    const x = trouverExemplaire(db, ctx.params['code_barre']);
    const b = asBody(ctx.body);
    const etat = optionalEnum(b, 'etat', 'état', ETATS_EXEMPLAIRE);
    const statut = optionalEnum(b, 'statut', 'statut', STATUTS_EXEMPLAIRE);

    if (statut !== null && statut !== x.statut) {
      if (statut === 'emprunte') {
        throw badRequest('Utilisez « Enregistrer un emprunt » pour prêter un exemplaire');
      }
      if (empruntOuvert(db, x.code_barre)) {
        throw conflict('Exemplaire emprunté : enregistrez d’abord son retour');
      }
      x.statut = statut;
    }
    if (etat !== null) x.etat = etat;
    return ok(toExemplaire(db, x));
  }),
];

// =============================================================================
//  EMPRUNTS
// =============================================================================
const empruntsRoutes = [
  route('GET', API_PATHS.emprunts.liste, (ctx) => {
    requireAdmin(ctx);
    const { db, query } = ctx;
    const enCours = qBool(query, 'en_cours');
    const enRetard = qBool(query, 'en_retard');
    const utilisateur = qInt(query, 'utilisateur');
    const mois = qString(query, 'mois');
    const code = qString(query, 'code_barre')?.toUpperCase() ?? null;
    const q = qString(query, 'q');
    const items = db.emprunts
      .map((e) => toEmprunt(db, e))
      .filter(
        (e) =>
          (enCours === null || (e.date_retour_effective === null) === enCours) &&
          (enRetard === null || e.en_retard === enRetard) &&
          (utilisateur === null || e.id_utilisateur === utilisateur) &&
          (mois === null || e.date_emprunt.startsWith(mois)) &&
          (code === null || e.code_barre === code) &&
          matchesSearch(
            q,
            e.code_barre,
            e.livre.titre,
            `${e.utilisateur.prenom} ${e.utilisateur.nom}`,
            e.utilisateur.email,
          ),
      )
      .sort(parDateDesc((e) => e.date_emprunt));
    return ok(paginate(items, query));
  }),

  route('GET', API_PATHS.emprunts.moi, (ctx) => {
    const user = requireUser(ctx);
    const enCours = qBool(ctx.query, 'en_cours');
    const items = ctx.db.emprunts
      .filter((e) => e.id_utilisateur === user.id_utilisateur)
      .filter((e) => enCours === null || (e.date_retour_effective === null) === enCours)
      .map((e) => toEmprunt(ctx.db, e))
      .sort(parDateDesc((e) => e.date_emprunt));
    return ok(paginate(items, ctx.query));
  }),

  // Enregistrement d'un prêt au comptoir (admin)
  route('POST', API_PATHS.emprunts.liste, (ctx) => {
    requireAdmin(ctx);
    const b = asBody(ctx.body);
    const emprunt = creerEmprunt(ctx.db, {
      id_utilisateur: requiredNumber(b, 'id_utilisateur', 'adhérent', { entier: true }),
      code_barre: requiredString(b, 'code_barre', 'code-barres').toUpperCase(),
      date_emprunt: optionalDate(b, 'date_emprunt', 'date d’emprunt'),
      date_retour_prevue: optionalDate(b, 'date_retour_prevue', 'date de retour prévue'),
    });
    return created(toEmprunt(ctx.db, emprunt));
  }),

  route('POST', API_PATHS.emprunts.retour, (ctx) => {
    requireAdmin(ctx);
    const { db } = ctx;
    const emprunt = db.emprunts.find((e) => e.id_emprunt === pathId(ctx.params));
    if (!emprunt) throw notFound('Emprunt introuvable');
    const amende = enregistrerRetour(db, emprunt);
    return ok({ emprunt: toEmprunt(db, emprunt), amende: amende && toAmende(db, amende) });
  }),
];

// =============================================================================
//  RÉSERVATIONS
// =============================================================================
const reservationsRoutes = [
  route('GET', API_PATHS.reservations.liste, (ctx) => {
    requireAdmin(ctx);
    const { db, query } = ctx;
    const statut = qString(query, 'statut');
    const utilisateur = qInt(query, 'utilisateur');
    const livre = qInt(query, 'livre');
    const q = qString(query, 'q');
    const items = db.reservations
      .filter(
        (r) =>
          (statut === null || r.statut === statut) &&
          (utilisateur === null || r.id_utilisateur === utilisateur) &&
          (livre === null || r.id_livre === livre),
      )
      .map((r) => toReservation(db, r))
      .filter((r) =>
        matchesSearch(
          q,
          r.livre.titre,
          `${r.utilisateur.prenom} ${r.utilisateur.nom}`,
          r.utilisateur.email,
        ),
      )
      .sort(parDateDesc((r) => r.date_reservation));
    return ok(paginate(items, query));
  }),

  route('GET', API_PATHS.reservations.moi, (ctx) => {
    const user = requireUser(ctx);
    const items = ctx.db.reservations
      .filter((r) => r.id_utilisateur === user.id_utilisateur)
      .map((r) => toReservation(ctx.db, r))
      .sort(parDateDesc((r) => r.date_reservation));
    return ok(paginate(items, ctx.query));
  }),

  route('POST', API_PATHS.reservations.liste, (ctx) => {
    const user = requireAdherent(ctx);
    const idLivre = requiredNumber(asBody(ctx.body), 'id_livre', 'livre', { entier: true });
    return created(toReservation(ctx.db, creerReservation(ctx.db, user, idLivre)));
  }),

  // Changement de statut : l'admin gère tout le cycle, l'adhérent peut seulement annuler.
  route('PATCH', API_PATHS.reservations.detail, (ctx) => {
    const user = requireUser(ctx);
    const { db } = ctx;
    const idUtilisateur = pathId(ctx.params, 'id_utilisateur');
    const idLivre = pathId(ctx.params, 'id_livre');
    const r = db.reservations.find(
      (x) => x.id_utilisateur === idUtilisateur && x.id_livre === idLivre,
    );
    if (!r) throw notFound('Réservation introuvable');

    const statut = requiredEnum(asBody(ctx.body), 'statut', 'statut', STATUTS_RESERVATION);
    if (user.role !== 'admin') {
      if (r.id_utilisateur !== user.id_utilisateur)
        throw forbidden('Cette réservation ne vous appartient pas');
      if (statut !== 'annulee') throw forbidden('Vous pouvez seulement annuler votre réservation');
    }
    changerStatutReservation(db, r, statut);
    return ok(toReservation(db, r));
  }),
];

// =============================================================================
//  AMENDES
// =============================================================================
const amendesRoutes = [
  route('GET', API_PATHS.amendes.liste, (ctx) => {
    requireAdmin(ctx);
    const { db, query } = ctx;
    const payee = qBool(query, 'payee');
    const utilisateur = qInt(query, 'utilisateur');
    const q = qString(query, 'q');
    const items = db.amendes
      .map((a) => toAmende(db, a))
      .filter(
        (a) =>
          (payee === null || a.payee === payee) &&
          (utilisateur === null || a.utilisateur.id_utilisateur === utilisateur) &&
          matchesSearch(
            q,
            a.emprunt.livre.titre,
            a.emprunt.code_barre,
            `${a.utilisateur.prenom} ${a.utilisateur.nom}`,
            a.utilisateur.email,
          ),
      )
      .sort((a, b) => Number(a.payee) - Number(b.payee) || b.id_amende - a.id_amende);
    return ok(paginate(items, query));
  }),

  route('GET', API_PATHS.amendes.moi, (ctx) => {
    const user = requireUser(ctx);
    const items = ctx.db.amendes
      .map((a) => toAmende(ctx.db, a))
      .filter((a) => a.utilisateur.id_utilisateur === user.id_utilisateur)
      .sort((a, b) => Number(a.payee) - Number(b.payee) || b.id_amende - a.id_amende);
    return ok(paginate(items, ctx.query));
  }),

  route('PATCH', API_PATHS.amendes.payer, (ctx) => {
    requireAdmin(ctx);
    const a = ctx.db.amendes.find((x) => x.id_amende === pathId(ctx.params));
    if (!a) throw notFound('Amende introuvable');
    if (a.payee) throw conflict('Cette amende est déjà payée');
    a.payee = true;
    return ok(toAmende(ctx.db, a));
  }),
];

export const circulationRoutes = [
  ...exemplairesRoutes,
  ...empruntsRoutes,
  ...reservationsRoutes,
  ...amendesRoutes,
];
