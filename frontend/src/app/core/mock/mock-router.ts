import { HttpParams } from '@angular/common/http';
import { MockDb, UtilisateurRow } from './mock-db.model';

/** Méthodes HTTP gérées par le faux backend. */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** Contexte transmis à chaque handler (équivalent des dépendances FastAPI). */
export interface MockContext {
  db: MockDb;
  /** Paramètres de chemin, ex. { id: '4' }. */
  params: Readonly<Record<string, string>>;
  query: HttpParams;
  body: unknown;
  /** Utilisateur authentifié (déduit du token), null si anonyme. */
  user: UtilisateurRow | null;
}

export interface MockResponse {
  status: number;
  body: unknown;
}

export type MockHandler = (ctx: MockContext) => MockResponse;

export interface MockRoute {
  method: HttpMethod;
  path: string;
  handler: MockHandler;
}

/** Erreur HTTP métier, convertie en réponse { detail } comme une HTTPException FastAPI. */
export class MockHttpError extends Error {
  constructor(
    readonly status: number,
    readonly detail: string,
  ) {
    super(detail);
  }
}

// --- Fabriques de réponses et d'erreurs --------------------------------------
export const ok = (body: unknown): MockResponse => ({ status: 200, body });
export const created = (body: unknown): MockResponse => ({ status: 201, body });
export const noContent = (): MockResponse => ({ status: 204, body: null });

export const badRequest = (detail: string) => new MockHttpError(400, detail);
export const unauthorized = (detail = 'Authentification requise') => new MockHttpError(401, detail);
export const forbidden = (detail: string) => new MockHttpError(403, detail);
export const notFound = (detail: string) => new MockHttpError(404, detail);
export const conflict = (detail: string) => new MockHttpError(409, detail);

export const route = (method: HttpMethod, path: string, handler: MockHandler): MockRoute => ({
  method,
  path,
  handler,
});

// --- Correspondance chemin → route --------------------------------------------
interface CompiledRoute extends MockRoute {
  segments: string[];
  /** Nombre de segments littéraux : « /commandes/moi » l'emporte sur « /commandes/:id ». */
  specificite: number;
}

export type RouteMatch =
  | { kind: 'found'; route: MockRoute; params: Record<string, string> }
  | { kind: 'method-not-allowed' }
  | { kind: 'not-found' };

const split = (path: string) => path.split('/').filter(Boolean);

export class MockRouter {
  private readonly routes: CompiledRoute[];

  constructor(routes: readonly MockRoute[]) {
    this.routes = routes.map((r) => {
      const segments = split(r.path);
      return { ...r, segments, specificite: segments.filter((s) => !s.startsWith(':')).length };
    });
  }

  match(method: string, path: string): RouteMatch {
    const parts = split(path);
    const candidats = this.routes
      .map((r) => ({ r, params: this.matchSegments(r.segments, parts) }))
      .filter((c): c is { r: CompiledRoute; params: Record<string, string> } => c.params !== null);

    if (candidats.length === 0) return { kind: 'not-found' };

    const pourMethode = candidats
      .filter((c) => c.r.method === method)
      .sort((a, b) => b.r.specificite - a.r.specificite);
    const meilleur = pourMethode[0];
    return meilleur
      ? { kind: 'found', route: meilleur.r, params: meilleur.params }
      : { kind: 'method-not-allowed' };
  }

  private matchSegments(segments: string[], parts: string[]): Record<string, string> | null {
    if (segments.length !== parts.length) return null;
    const params: Record<string, string> = {};
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const part = parts[i];
      if (seg.startsWith(':')) {
        params[seg.slice(1)] = decodeURIComponent(part);
      } else if (seg !== part) {
        return null;
      }
    }
    return params;
  }
}
