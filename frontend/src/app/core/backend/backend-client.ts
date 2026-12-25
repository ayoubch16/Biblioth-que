import { traduire, langueCourante } from '../i18n/langue.service';
import {
  HttpBackend,
  HttpClient,
  HttpErrorResponse,
  HttpHeaders,
  HttpParams,
} from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { STORAGE_KEYS } from '../config/app.constants';
import { PageBackend, TokensBackend } from './backend-types';

/** Erreur renvoyée par le backend (ou réseau), avec le corps FastAPI tel quel. */
export class BackendError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    super(`Backend ${status}`);
  }

  /** `detail` texte de l'erreur FastAPI (vide si c'est une liste de validation). */
  get detail(): string {
    const d = (this.body as { detail?: unknown } | null)?.detail;
    return typeof d === 'string' ? d : '';
  }
}

export const erreur = (status: number, detail: string) => new BackendError(status, { detail });

type Methode = 'GET' | 'POST' | 'PATCH' | 'DELETE';

interface Options {
  body?: unknown;
  query?: Record<string, string | number | boolean>;
  /** false = route publique : aucun jeton envoyé. */
  auth?: boolean;
}

/** Taille de page maximale acceptée par le backend (TAILLE_MAX). */
const TAILLE_MAX = 100;

function lireTokens(): TokensBackend | null {
  try {
    const brut = localStorage.getItem(STORAGE_KEYS.backendSession);
    const t = brut ? (JSON.parse(brut) as Partial<TokensBackend>) : null;
    return t?.access_token && t.refresh_token ? (t as TokensBackend) : null;
  } catch {
    return null;
  }
}

function ecrireTokens(tokens: TokensBackend | null): void {
  try {
    if (tokens) localStorage.setItem(STORAGE_KEYS.backendSession, JSON.stringify(tokens));
    else localStorage.removeItem(STORAGE_KEYS.backendSession);
  } catch {
    // Stockage indisponible : la session ne survivra pas au rafraîchissement.
  }
}

/**
 * Accès HTTP au vrai backend FastAPI (environment.backendUrl).
 * - HttpClient sans intercepteurs : ces requêtes ne repassent pas par l'adaptateur ;
 * - gère la paire de jetons : le jeton d'accès (court) est renouvelé automatiquement
 *   avec le refresh token sur un 401, une seule fois par requête.
 */
@Injectable({ providedIn: 'root' })
export class BackendClient {
  private readonly http = new HttpClient(inject(HttpBackend));
  private tokens = lireTokens();
  private renouvellement: Promise<boolean> | null = null;

  get connecte(): boolean {
    return this.tokens !== null;
  }

  /** Jeton d'accès courant (envoyé au proxy IA de production, qui le vérifie). */
  get jetonAcces(): string | null {
    return this.tokens?.access_token ?? null;
  }

  /** Renouvelle le jeton d'accès s'il a expiré (en lisant le compte connecté). */
  async rafraichirSession(): Promise<void> {
    await this.get('/compte/moi');
  }

  ouvrirSession(tokens: TokensBackend): void {
    if (this.tokens && this.tokens.refresh_token !== tokens.refresh_token) this.revoquer();
    this.tokens = tokens;
    ecrireTokens(tokens);
  }

  /** Déconnexion : le refresh token est révoqué côté serveur (sans attendre la réponse). */
  fermerSession(): void {
    if (!this.tokens) return;
    this.revoquer();
    this.tokens = null;
    ecrireTokens(null);
  }

  get<T>(chemin: string, query?: Options['query'], auth = true): Promise<T> {
    return this.requete<T>('GET', chemin, { query, auth });
  }
  post<T>(chemin: string, body: unknown = {}, auth = true): Promise<T> {
    return this.requete<T>('POST', chemin, { body, auth });
  }
  patch<T>(chemin: string, body: unknown): Promise<T> {
    return this.requete<T>('PATCH', chemin, { body });
  }
  delete(chemin: string): Promise<void> {
    return this.requete<void>('DELETE', chemin);
  }

  /** Lit toutes les pages d'une liste paginée ({ items, total, page, taille, pages }). */
  async toutesLesPages<T>(chemin: string, auth = true): Promise<T[]> {
    const items: T[] = [];
    for (let page = 1; ; page++) {
      const res = await this.get<PageBackend<T>>(chemin, { page, taille: TAILLE_MAX }, auth);
      items.push(...res.items);
      if (page >= res.pages) return items;
    }
  }

  async requete<T>(methode: Methode, chemin: string, options: Options = {}): Promise<T> {
    const auth = options.auth ?? true;
    if (auth && !this.tokens) throw erreur(401, 'Session expirée, reconnectez-vous');
    try {
      return await this.envoyer<T>(methode, chemin, options, auth);
    } catch (e) {
      if (e instanceof BackendError && e.status === 401 && auth && (await this.renouveler())) {
        return this.envoyer<T>(methode, chemin, options, auth);
      }
      throw e;
    }
  }

  private async envoyer<T>(
    methode: Methode,
    chemin: string,
    { body, query }: Options,
    auth: boolean,
  ): Promise<T> {
    let headers = new HttpHeaders().set('Accept-Language', langueCourante());
    if (auth && this.tokens)
      headers = headers.set('Authorization', `Bearer ${this.tokens.access_token}`);
    let params = new HttpParams();
    for (const [k, v] of Object.entries(query ?? {})) params = params.set(k, String(v));
    try {
      return await firstValueFrom(
        this.http.request<T>(methode, `${environment.backendUrl}${chemin}`, {
          body: methode === 'GET' || methode === 'DELETE' ? undefined : body,
          headers,
          params,
        }),
      );
    } catch (e) {
      throw versBackendError(e);
    }
  }

  /** Renouvelle la paire de jetons (une seule requête même si plusieurs appels échouent en même temps). */
  private renouveler(): Promise<boolean> {
    const refresh = this.tokens?.refresh_token;
    if (!refresh) return Promise.resolve(false);
    this.renouvellement ??= firstValueFrom(
      this.http.post<TokensBackend>(`${environment.backendUrl}/auth/refresh`, {
        refresh_token: refresh,
      }),
    )
      .then((tokens) => {
        this.tokens = tokens;
        ecrireTokens(tokens);
        return true;
      })
      .catch(() => {
        this.tokens = null;
        ecrireTokens(null);
        return false;
      })
      .finally(() => (this.renouvellement = null));
    return this.renouvellement;
  }

  private revoquer(): void {
    const refresh = this.tokens?.refresh_token;
    if (!refresh) return;
    this.http
      .post(`${environment.backendUrl}/auth/logout`, { refresh_token: refresh })
      .subscribe({ error: () => undefined });
  }
}

function versBackendError(e: unknown): BackendError {
  if (!(e instanceof HttpErrorResponse)) return erreur(500, 'Erreur inattendue');
  // status 0 : serveur arrêté ; 502/504 : le proxy de ng serve n'arrive pas à le joindre.
  if (e.status === 0 || e.status === 502 || e.status === 504) {
    return erreur(
      503,
      traduire('Le serveur de la bibliothèque est injoignable. Vérifiez que le backend FastAPI est démarré.'),
    );
  }
  const corps =
    e.error && typeof e.error === 'object' && 'detail' in e.error
      ? e.error
      : { detail: e.statusText || `Erreur ${e.status}` };
  return new BackendError(e.status, corps);
}
