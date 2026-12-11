import { HttpInterceptorFn } from '@angular/common/http';
import { Injector, inject } from '@angular/core';
import { Observable, from, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';

/**
 * Chargement à la demande du faux serveur (moteur, règles métier, handlers) :
 * il n'alourdit pas le bundle initial et n'est jamais téléchargé si useMock = false.
 */
const serveur = () => import('./mock-server');

/**
 * Faux backend FastAPI : intercepte les requêtes vers environment.apiUrl et y
 * répond depuis la base en mémoire. N'est enregistré que si environment.useMock = true.
 */
export const mockBackendInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) return next(req);
  // inject() doit être appelé ici, de façon synchrone (contexte d'injection).
  const injector = inject(Injector);
  return from(serveur()).pipe(switchMap(({ repondreMock }) => repondreMock(req, injector)));
};

/** Fabrique de l'action DEMO_RESET (bouton « Réinitialiser la démo »). */
export function reinitialisationDemo(): () => Observable<unknown> {
  const injector = inject(Injector);
  return () =>
    from(serveur()).pipe(switchMap(({ reinitialiserMock }) => reinitialiserMock(injector)));
}
