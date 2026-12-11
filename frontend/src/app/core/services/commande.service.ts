import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_PATHS, apiUrl } from '../api/api-endpoints';
import { toHttpParams } from '../api/http-params';
import { Commande, CommandeFiltres, Page, PageParams, StatutCommande } from '../models';

/** Commandes de la boutique. */
@Injectable({ providedIn: 'root' })
export class CommandeService {
  private readonly http = inject(HttpClient);

  list(filtres?: CommandeFiltres): Observable<Page<Commande>> {
    return this.http.get<Page<Commande>>(apiUrl(API_PATHS.commandes.liste), {
      params: toHttpParams(filtres),
    });
  }

  mesCommandes(filtres?: PageParams): Observable<Page<Commande>> {
    return this.http.get<Page<Commande>>(apiUrl(API_PATHS.commandes.moi), {
      params: toHttpParams(filtres),
    });
  }

  get(id: number): Observable<Commande> {
    return this.http.get<Commande>(apiUrl(API_PATHS.commandes.detail, { id }));
  }

  changerStatut(id: number, statut: StatutCommande): Observable<Commande> {
    return this.http.patch<Commande>(apiUrl(API_PATHS.commandes.statut, { id }), { statut });
  }
}
