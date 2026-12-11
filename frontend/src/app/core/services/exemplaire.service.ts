import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_PATHS, apiUrl } from '../api/api-endpoints';
import { sansGestionErreur } from '../api/http-context';
import { toHttpParams } from '../api/http-params';
import { Exemplaire, ExemplaireCreate, ExemplaireFiltres, ExemplaireUpdate, Page } from '../models';

/** Exemplaires physiques (admin). Identifiés par leur code-barres ; jamais supprimés (statut « perdu »). */
@Injectable({ providedIn: 'root' })
export class ExemplaireService {
  private readonly http = inject(HttpClient);

  list(filtres?: ExemplaireFiltres): Observable<Page<Exemplaire>> {
    return this.http.get<Page<Exemplaire>>(apiUrl(API_PATHS.exemplaires.liste), {
      params: toHttpParams(filtres),
    });
  }

  /**
   * @param silencieux true : pas de snackbar en cas d'erreur (ex. aperçu pendant la
   *   saisie d'un code-barres, où un 404 est un cas normal affiché dans la page).
   */
  get(codeBarre: string, { silencieux = false } = {}): Observable<Exemplaire> {
    return this.http.get<Exemplaire>(
      apiUrl(API_PATHS.exemplaires.detail, { code_barre: codeBarre }),
      silencieux ? { context: sansGestionErreur() } : {},
    );
  }

  create(body: ExemplaireCreate): Observable<Exemplaire> {
    return this.http.post<Exemplaire>(apiUrl(API_PATHS.exemplaires.liste), body);
  }

  update(codeBarre: string, body: ExemplaireUpdate): Observable<Exemplaire> {
    return this.http.patch<Exemplaire>(
      apiUrl(API_PATHS.exemplaires.detail, { code_barre: codeBarre }),
      body,
    );
  }
}
