import { HttpErrorResponse, HttpParams, HttpRequest, HttpResponse } from '@angular/common/http';
import { Injector } from '@angular/core';
import { Observable, switchMap, throwError, timer } from 'rxjs';
import { environment } from '../../../environments/environment';
import { executeMockRequest } from './mock-engine';
import { MockDatabase } from './mock-database';

/** Latence réseau simulée (ms). */
const LATENCE_MIN = 200;
const LATENCE_MAX = 500;

const STATUS_TEXT: Record<number, string> = {
  200: 'OK',
  201: 'Created',
  204: 'No Content',
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  405: 'Method Not Allowed',
  409: 'Conflict',
  500: 'Internal Server Error',
};

/**
 * Faux serveur FastAPI : répond à une requête depuis la base en mémoire.
 * Module chargé à la demande par mockBackendInterceptor (hors du bundle initial).
 */
export function repondreMock(
  req: HttpRequest<unknown>,
  injector: Injector,
): Observable<HttpResponse<unknown>> {
  const database = injector.get(MockDatabase);
  // Paramètres éventuellement écrits directement dans l'URL + ceux passés via HttpParams
  const [chemin, queryString = ''] = req.url.slice(environment.apiUrl.length).split('?');
  let query = new HttpParams({ fromString: queryString });
  for (const key of req.params.keys()) query = query.set(key, req.params.get(key) ?? '');

  return database.ready().pipe(
    switchMap(() => {
      const res = executeMockRequest(database, {
        method: req.method,
        path: chemin,
        query,
        body: req.body,
        authorization: req.headers.get('Authorization'),
      });
      if (res.status < 400 && req.method !== 'GET') database.persist();

      const latence = LATENCE_MIN + Math.random() * (LATENCE_MAX - LATENCE_MIN);
      const statusText = STATUS_TEXT[res.status] ?? '';
      return timer(latence).pipe(
        switchMap(() =>
          res.status < 400
            ? [new HttpResponse({ status: res.status, statusText, body: res.body, url: req.url })]
            : throwError(
                () =>
                  new HttpErrorResponse({
                    status: res.status,
                    statusText,
                    error: res.body,
                    url: req.url,
                  }),
              ),
        ),
      );
    }),
  );
}

/** Réinitialise les données de démo (action DEMO_RESET). */
export const reinitialiserMock = (injector: Injector) => injector.get(MockDatabase).reset();
