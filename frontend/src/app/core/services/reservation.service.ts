import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_PATHS, apiUrl } from '../api/api-endpoints';
import { toHttpParams } from '../api/http-params';
import { Page, PageParams, Reservation, ReservationFiltres, StatutReservation } from '../models';

/** Réservations (association RESERVER, clé = utilisateur + livre). */
@Injectable({ providedIn: 'root' })
export class ReservationService {
  private readonly http = inject(HttpClient);

  /** Toutes les réservations (admin). */
  list(filtres?: ReservationFiltres): Observable<Page<Reservation>> {
    return this.http.get<Page<Reservation>>(apiUrl(API_PATHS.reservations.liste), {
      params: toHttpParams(filtres),
    });
  }

  mesReservations(filtres?: PageParams): Observable<Page<Reservation>> {
    return this.http.get<Page<Reservation>>(apiUrl(API_PATHS.reservations.moi), {
      params: toHttpParams(filtres),
    });
  }

  /** Réserve un livre pour l'utilisateur connecté. */
  reserver(idLivre: number): Observable<Reservation> {
    return this.http.post<Reservation>(apiUrl(API_PATHS.reservations.liste), { id_livre: idLivre });
  }

  changerStatut(
    r: Pick<Reservation, 'id_utilisateur' | 'id_livre'>,
    statut: StatutReservation,
  ): Observable<Reservation> {
    return this.http.patch<Reservation>(
      apiUrl(API_PATHS.reservations.detail, {
        id_utilisateur: r.id_utilisateur,
        id_livre: r.id_livre,
      }),
      { statut },
    );
  }

  /** Raccourci : annulation par l'adhérent ou l'admin. */
  annuler(r: Pick<Reservation, 'id_utilisateur' | 'id_livre'>): Observable<Reservation> {
    return this.changerStatut(r, 'annulee');
  }
}
