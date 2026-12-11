import { IsoDate, LivreResume, PageParams, UtilisateurResume } from './common.model';

export const STATUTS_RESERVATION = ['en_attente', 'prete', 'annulee', 'honoree'] as const;
export type StatutReservation = (typeof STATUTS_RESERVATION)[number];

/** Association RESERVER : identifiée par le couple (id_utilisateur, id_livre). */
export interface Reservation {
  id_utilisateur: number;
  id_livre: number;
  date_reservation: IsoDate;
  statut: StatutReservation;
  livre: LivreResume;
  utilisateur: UtilisateurResume;
}

/** POST /reservations : l'utilisateur est celui du token. */
export interface ReservationCreate {
  id_livre: number;
}

/** PATCH /reservations/{id_utilisateur}/{id_livre} */
export interface ReservationStatutUpdate {
  statut: StatutReservation;
}

/** Paramètres de GET /reservations (admin). */
export interface ReservationFiltres extends PageParams {
  statut?: StatutReservation;
  utilisateur?: number;
  livre?: number;
  /** Recherche : titre, nom ou e-mail de l'adhérent. */
  q?: string;
}
