import { HttpParams } from '@angular/common/http';
import { circulationRoutes } from './handlers/circulation.handlers';
import { comptesRoutes } from './handlers/comptes.handlers';
import { livresRoutes } from './handlers/livres.handlers';
import { auteursRoutes, categoriesRoutes, editeursRoutes } from './handlers/referentiels.handlers';
import { venteRoutes } from './handlers/vente.handlers';
import { utilisateurDuToken } from './mock-auth';
import { MockDb, UtilisateurRow } from './mock-db.model';
import { MockHttpError, MockResponse, MockRouter } from './mock-router';

/** Toutes les routes du faux backend. */
export const mockRouter = new MockRouter([
  ...comptesRoutes,
  ...livresRoutes,
  ...auteursRoutes,
  ...editeursRoutes,
  ...categoriesRoutes,
  ...circulationRoutes,
  ...venteRoutes,
]);

export interface MockRequest {
  method: string;
  /** Chemin relatif à apiUrl, ex. "/livres/4". */
  path: string;
  query: HttpParams;
  body: unknown;
  authorization: string | null;
  /**
   * Utilisateur déjà identifié par l'appelant (adaptateur du vrai backend).
   * Absent : l'utilisateur est déduit du token mock.
   */
  utilisateur?: UtilisateurRow | null;
}

/** Accès à la base, pour pouvoir la restaurer en cas d'erreur. */
export interface MockStore {
  get(): MockDb;
  set(db: MockDb): void;
}

const erreur = (status: number, detail: string): MockResponse => ({ status, body: { detail } });

/**
 * Exécute une requête sur le faux backend (sans Angular : testable unitairement).
 * Chaque requête d'écriture est transactionnelle : la base est restaurée si une erreur survient.
 * Le corps renvoyé est une copie, pour que l'appelant ne puisse pas modifier la base par référence.
 */
export function executeMockRequest(store: MockStore, req: MockRequest): MockResponse {
  const match = mockRouter.match(req.method, req.path);
  if (match.kind === 'not-found') return erreur(404, 'Not Found');
  if (match.kind === 'method-not-allowed') return erreur(405, 'Method Not Allowed');

  const ecriture = req.method !== 'GET';
  const sauvegarde = ecriture ? structuredClone(store.get()) : null;
  try {
    const db = store.get();
    const res = match.route.handler({
      db,
      params: match.params,
      query: req.query,
      body: req.body,
      user:
        req.utilisateur !== undefined ? req.utilisateur : utilisateurDuToken(db, req.authorization),
    });
    return { status: res.status, body: structuredClone(res.body) };
  } catch (e) {
    if (sauvegarde) store.set(sauvegarde);
    if (e instanceof MockHttpError) return erreur(e.status, e.detail);
    console.error('[mock] Erreur inattendue', e);
    return erreur(500, 'Erreur interne du serveur de démonstration');
  }
}
