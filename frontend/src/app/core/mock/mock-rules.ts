import { traduire } from '../i18n/langue.service';
/**
 * Règles de gestion partagées entre plusieurs handlers (numéros = règles du cahier des charges).
 * Toutes ces fonctions modifient la base en mémoire ; en cas d'erreur, l'intercepteur
 * restaure l'état précédent (chaque requête est « transactionnelle »).
 */
import { AMENDE_PAR_JOUR, DUREE_EMPRUNT_JOURS } from '../config/app.constants';
import {
  AmendeRow,
  EmpruntRow,
  ExemplaireRow,
  MockDb,
  ReservationRow,
  UtilisateurRow,
} from './mock-db.model';
import { livreRow } from './mock-mappers';
import { badRequest, conflict, notFound } from './mock-router';
import { addDays, diffDays, nextId, today } from './mock-utils';

const estOuvert = (e: EmpruntRow) => e.date_retour_effective === null;
const RESERVATION_ACTIVE = new Set<ReservationRow['statut']>(['en_attente', 'prete']);

/** Emprunt non rendu d'un exemplaire (règle 3 : au plus un). */
export const empruntOuvert = (db: MockDb, codeBarre: string) =>
  db.emprunts.find((e) => e.code_barre === codeBarre && estOuvert(e));

// =============================================================================
//  EXEMPLAIRES MIS DE CÔTÉ POUR UNE RÉSERVATION
// =============================================================================

/** Passe un exemplaire disponible du livre au statut « reserve ». */
export function mettreDeCote(db: MockDb, idLivre: number): ExemplaireRow {
  const x = db.exemplaires.find((e) => e.id_livre === idLivre && e.statut === 'disponible');
  if (!x) throw conflict('Aucun exemplaire disponible à mettre de côté pour ce livre');
  x.statut = 'reserve';
  return x;
}

/** Remet en rayon un exemplaire « reserve » du livre (s'il y en a un). */
export function libererExemplaireReserve(db: MockDb, idLivre: number): void {
  const x = db.exemplaires.find((e) => e.id_livre === idLivre && e.statut === 'reserve');
  if (x) x.statut = 'disponible';
}

// =============================================================================
//  EMPRUNT
// =============================================================================
export interface NouvelEmprunt {
  id_utilisateur: number;
  code_barre: string;
  date_emprunt?: string | null;
  date_retour_prevue?: string | null;
}

export function creerEmprunt(db: MockDb, data: NouvelEmprunt): EmpruntRow {
  const user = db.utilisateurs.find((u) => u.id_utilisateur === data.id_utilisateur);
  if (!user) throw notFound('Adhérent introuvable');
  if (user.role !== 'adherent') throw badRequest('Seuls les adhérents peuvent emprunter');
  if (!user.actif) throw conflict(`Le compte de ${user.prenom} ${user.nom} est désactivé`); // règle 2

  const x = db.exemplaires.find((e) => e.code_barre === data.code_barre);
  if (!x) throw notFound(`Aucun exemplaire avec le code-barres « ${data.code_barre} »`);
  if (empruntOuvert(db, x.code_barre)) throw conflict(traduire('Cet exemplaire est déjà emprunté')); // règle 3
  if (x.statut === 'perdu') throw conflict(traduire('Cet exemplaire est déclaré perdu'));

  const reservation = db.reservations.find(
    (r) =>
      r.id_utilisateur === user.id_utilisateur && r.id_livre === x.id_livre && r.statut === 'prete',
  );
  if (x.statut === 'reserve' && !reservation) {
    throw conflict('Cet exemplaire est mis de côté pour la réservation d’un autre adhérent');
  }

  const dateEmprunt = data.date_emprunt ?? today();
  const dateRetour = data.date_retour_prevue ?? addDays(dateEmprunt, DUREE_EMPRUNT_JOURS);
  if (dateRetour < dateEmprunt) {
    throw badRequest(traduire('La date de retour prévue doit être postérieure à la date d’emprunt')); // règle 4
  }

  // La réservation « prête » de cet adhérent est honorée par cet emprunt.
  if (reservation) {
    reservation.statut = 'honoree';
    // Un autre exemplaire avait été mis de côté : on le remet en rayon.
    if (x.statut !== 'reserve') libererExemplaireReserve(db, x.id_livre);
  }

  x.statut = 'emprunte';
  const emprunt: EmpruntRow = {
    id_emprunt: nextId(db.emprunts, (e) => e.id_emprunt),
    date_emprunt: dateEmprunt,
    date_retour_prevue: dateRetour,
    date_retour_effective: null,
    id_utilisateur: user.id_utilisateur,
    code_barre: x.code_barre,
  };
  db.emprunts.push(emprunt);
  return emprunt;
}

// =============================================================================
//  RETOUR
// =============================================================================
export function enregistrerRetour(db: MockDb, emprunt: EmpruntRow): AmendeRow | null {
  if (!estOuvert(emprunt)) throw conflict('Cet emprunt a déjà été rendu');

  emprunt.date_retour_effective = today();
  const x = db.exemplaires.find((e) => e.code_barre === emprunt.code_barre);
  if (x) x.statut = 'disponible';

  const joursRetard = diffDays(emprunt.date_retour_prevue, emprunt.date_retour_effective);
  if (joursRetard <= 0) return null;

  // Règle 10 : l'amende est liée à cet emprunt précis.
  const amende: AmendeRow = {
    id_amende: nextId(db.amendes, (a) => a.id_amende),
    montant: joursRetard * AMENDE_PAR_JOUR,
    payee: false,
    id_emprunt: emprunt.id_emprunt,
  };
  db.amendes.push(amende);
  return amende;
}

// =============================================================================
//  RÉSERVATION
// =============================================================================
/**
 * Crée une réservation « en_attente ». La clé étant (utilisateur, livre),
 * une ancienne réservation annulée ou honorée est réutilisée.
 */
export function creerReservation(
  db: MockDb,
  user: UtilisateurRow,
  idLivre: number,
): ReservationRow {
  const livre = db.livres.find((l) => l.id_livre === idLivre);
  if (!livre) throw notFound('Livre introuvable');

  const dejaEmprunte = db.emprunts.some(
    (e) =>
      e.id_utilisateur === user.id_utilisateur &&
      estOuvert(e) &&
      db.exemplaires.some((x) => x.code_barre === e.code_barre && x.id_livre === idLivre),
  );
  if (dejaEmprunte) throw conflict(`Vous avez déjà « ${livre.titre} » en prêt`);

  const existante = db.reservations.find(
    (r) => r.id_utilisateur === user.id_utilisateur && r.id_livre === idLivre,
  );
  if (existante && RESERVATION_ACTIVE.has(existante.statut)) {
    throw conflict(`Vous avez déjà une réservation en cours pour « ${livre.titre} »`);
  }

  const reservation = existante ?? {
    id_utilisateur: user.id_utilisateur,
    id_livre: idLivre,
    date_reservation: today(),
    statut: 'en_attente' as const,
  };
  reservation.date_reservation = today();
  reservation.statut = 'en_attente';
  if (!existante) db.reservations.push(reservation);
  return reservation;
}

/** Transitions de statut autorisées pour une réservation. */
const TRANSITIONS_RESERVATION: Record<ReservationRow['statut'], ReservationRow['statut'][]> = {
  en_attente: ['prete', 'annulee'],
  prete: ['honoree', 'annulee'],
  annulee: [],
  honoree: [],
};

export function changerStatutReservation(
  db: MockDb,
  r: ReservationRow,
  statut: ReservationRow['statut'],
): void {
  if (!TRANSITIONS_RESERVATION[r.statut].includes(statut)) {
    throw conflict(`Impossible de passer une réservation de « ${r.statut} » à « ${statut} »`);
  }
  switch (statut) {
    case 'prete':
      mettreDeCote(db, r.id_livre);
      r.statut = 'prete';
      break;
    case 'annulee':
      if (r.statut === 'prete') libererExemplaireReserve(db, r.id_livre);
      r.statut = 'annulee';
      break;
    case 'honoree': {
      // L'adhérent récupère l'exemplaire mis de côté : un emprunt est créé.
      const x = db.exemplaires.find((e) => e.id_livre === r.id_livre && e.statut === 'reserve');
      if (!x)
        throw conflict(`Aucun exemplaire mis de côté pour « ${livreRow(db, r.id_livre).titre} »`);
      creerEmprunt(db, { id_utilisateur: r.id_utilisateur, code_barre: x.code_barre }); // → statut « honoree »
      break;
    }
  }
}
