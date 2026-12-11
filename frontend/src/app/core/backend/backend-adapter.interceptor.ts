import { HttpInterceptorFn } from '@angular/common/http';
import { Injector, inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';

/** Chargement à la demande de l'adaptateur (snapshot, écritures, handlers du mock). */
const adaptateur = () => import('./backend-server');

/**
 * Branche le frontend sur le vrai backend FastAPI : intercepte les requêtes du
 * contrat (environment.apiUrl) et les traduit vers environment.backendUrl.
 * N'est enregistré que si environment.useMock = false.
 */
export const backendAdapterInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) return next(req);
  const injector = inject(Injector);
  return from(adaptateur()).pipe(
    switchMap(({ repondreBackend }) => repondreBackend(req, injector)),
  );
};
