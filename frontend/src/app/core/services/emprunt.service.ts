import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_PATHS, apiUrl } from '../api/api-endpoints';
import { toHttpParams } from '../api/http-params';
import { Emprunt, EmpruntCreate, EmpruntFiltres, Page, PageParams, RetourEmprunt } from '../models';

/** Prêts et retours. */
@Injectable({ providedIn: 'root' })
export class EmpruntService {
  private readonly http = inject(HttpClient);

  /** Tous les emprunts (admin). */
  list(filtres?: EmpruntFiltres): Observable<Page<Emprunt>> {
    return this.http.get<Page<Emprunt>>(apiUrl(API_PATHS.emprunts.liste), {
      params: toHttpParams(filtres),
    });
  }

  /** Emprunts de l'utilisateur connecté. */
  mesEmprunts(filtres?: PageParams & { en_cours?: boolean }): Observable<Page<Emprunt>> {
    return this.http.get<Page<Emprunt>>(apiUrl(API_PATHS.emprunts.moi), {
      params: toHttpParams(filtres),
    });
  }

  /** Enregistre un prêt au comptoir (admin). */
  create(body: EmpruntCreate): Observable<Emprunt> {
    return this.http.post<Emprunt>(apiUrl(API_PATHS.emprunts.liste), body);
  }

  /** Enregistre le retour ; une amende est créée en cas de retard. */
  retour(idEmprunt: number): Observable<RetourEmprunt> {
    return this.http.post<RetourEmprunt>(apiUrl(API_PATHS.emprunts.retour, { id: idEmprunt }), {});
  }
}
