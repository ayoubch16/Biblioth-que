/**
 * Adaptateur vers le vrai backend FastAPI : répond aux requêtes du contrat
 * (docs/API.md, chemins de API_PATHS) en appelant les routes du backend.
 *
 * - /auth/* : traduits directement (connexion adhérent puis admin, jetons, profil) ;
 * - lectures : servies par les handlers du mock sur une image du backend (snapshot) ;
 * - écritures : validées par le handler mock sur une copie, puis appliquées au backend
 *   (backend-writes.ts) ; le snapshot est ensuite relu.
 *
 * Module chargé à la demande par backendAdapterInterceptor.
 */
import { HttpErrorResponse, HttpParams, HttpRequest, HttpResponse } from '@angular/common/http';
import { Injector } from '@angular/core';
import { Observable, from, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { API_PATHS } from '../api/api-endpoints';
import { TokenResponse } from '../models';
import { executeMockRequest, mockRouter } from '../mock/mock-engine';
import { MockResponse, created, ok } from '../mock/mock-router';
import { asBody } from '../mock/mock-utils';
import { BackendClient, BackendError, erreur } from './backend-client';
import { Snapshot, chargerSnapshot, versUtilisateur } from './backend-snapshot';
import { TokensBackend, UtilisateurBackend } from './backend-types';
import {
  ECRITURES,
  SANS_VALIDATION_MOCK,
  assurerPanier,
  modifierProfil,
  modifierUtilisateurAdmin,
} from './backend-writes';

/** Durée pendant laquelle un snapshot est réutilisé entre deux lectures (ms). */
const DUREE_CACHE = 5000;

const DETAIL_MAUVAIS_ESPACE = 'Ce compte ne peut pas se connecter par cet espace';

/** Cache du snapshot : partagé par les lectures simultanées, invalidé à chaque écriture. */
class CacheSnapshot {
  private courant: { connecte: boolean; date: number; snap: Promise<Snapshot> } | null = null;

  constructor(private readonly client: BackendClient) {}

  obtenir(connecte: boolean): Promise<Snapshot> {
    const c = this.courant;
    if (c && c.connecte === connecte && Date.now() - c.date < DUREE_CACHE) return c.snap;
    const snap = chargerSnapshot(this.client, connecte);
    this.courant = { connecte, date: Date.now(), snap };
    snap.catch(() => {
      if (this.courant?.snap === snap) this.courant = null;
    });
    return snap;
  }

  invalider(): void {
    this.courant = null;
  }
}

let cache: CacheSnapshot | null = null;

interface Requete {
  method: string;
  path: string;
  query: HttpParams;
  body: unknown;
  /** Le frontend envoie un token : l'utilisateur est connecté. */
  connecte: boolean;
}

export function repondreBackend(
  req: HttpRequest<unknown>,
  injector: Injector,
): Observable<HttpResponse<unknown>> {
  const client = injector.get(BackendClient);
  cache ??= new CacheSnapshot(client);
  const [path, queryString = ''] = req.url.slice(environment.apiUrl.length).split('?');
  let query = new HttpParams({ fromString: queryString });
  for (const key of req.params.keys()) query = query.set(key, req.params.get(key) ?? '');

  const requete: Requete = {
    method: req.method,
    path,
    query,
    body: req.body,
    connecte: req.headers.has('Authorization'),
  };

  return from(traiter(client, cache, requete).catch(versReponseErreur)).pipe(
    map((res) => {
      if (res.status >= 400) {
        throw new HttpErrorResponse({ status: res.status, error: res.body, url: req.url });
      }
      return new HttpResponse({ status: res.status, body: res.body, url: req.url });
    }),
  );
}

function versReponseErreur(e: unknown): MockResponse {
  if (e instanceof BackendError) return { status: e.status, body: e.body };
  console.error('[backend] Erreur inattendue', e);
  return { status: 500, body: { detail: 'Erreur inattendue de l’adaptateur backend' } };
}

async function traiter(
  client: BackendClient,
  cache: CacheSnapshot,
  req: Requete,
): Promise<MockResponse> {
  const cle = `${req.method} ${req.path}`;

  // --- Authentification -------------------------------------------------------------
  if (cle === `POST ${API_PATHS.auth.login}`) {
    const b = asBody(req.body);
    cache.invalider();
    return ok(await connexion(client, String(b['email'] ?? ''), String(b['mot_de_passe'] ?? '')));
  }
  if (cle === `POST ${API_PATHS.auth.register}`) {
    const b = asBody(req.body);
    await client.post(
      '/auth/inscription/adherent',
      {
        nom: b['nom'],
        prenom: b['prenom'],
        email: b['email'],
        mot_de_passe: b['mot_de_passe'],
        telephone: b['telephone'] || null,
      },
      false,
    );
    cache.invalider();
    return created(await connexion(client, String(b['email']), String(b['mot_de_passe'])));
  }
  if (!req.connecte) client.fermerSession(); // le frontend s'est déconnecté
  if (cle === `GET ${API_PATHS.auth.me}`) {
    return ok(versUtilisateur(await client.get<UtilisateurBackend>('/compte/moi')));
  }

  // --- Autres routes du contrat ----------------------------------------------------------
  const match = mockRouter.match(req.method, req.path);
  if (match.kind === 'not-found') return { status: 404, body: { detail: 'Not Found' } };
  if (match.kind === 'method-not-allowed')
    return { status: 405, body: { detail: 'Method Not Allowed' } };

  const relire = () => {
    cache.invalider();
    return cache.obtenir(req.connecte);
  };
  // Profil : seul le compte est nécessaire ; le snapshot complet n'est pas rechargé.
  const cleProfil = `${req.method} ${match.route.path}`;
  if (cleProfil === `PUT ${API_PATHS.utilisateurs.moi}`) {
    try {
      return await modifierProfil(client, asBody(req.body ?? {}));
    } finally {
      cache.invalider();
    }
  }
  // Modification d'un compte par l'administrateur : même principe, seul ce compte est lu.
  if (cleProfil === `PUT ${API_PATHS.utilisateurs.detail}`) {
    try {
      return await modifierUtilisateurAdmin(client, Number(match.params['id']), asBody(req.body ?? {}));
    } finally {
      cache.invalider();
    }
  }

  let snap = await cache.obtenir(req.connecte);
  // Le contrat crée le panier actif au premier accès.
  if (match.route.path.startsWith(API_PATHS.panier.panier))
    snap = await assurerPanier(client, snap, relire);

  const executer = (db: Snapshot['db']) =>
    executeMockRequest(
      { get: () => db, set: () => undefined },
      { ...req, authorization: null, utilisateur: snap.moi },
    );

  if (req.method === 'GET') return executer(snap.db);

  const routeCle = `${req.method} ${match.route.path}`;
  const ecriture = ECRITURES[routeCle];
  if (!ecriture)
    return { status: 405, body: { detail: 'Opération non disponible avec ce backend' } };

  // Validation par les règles du mock, sur une copie (aucun effet sur le snapshot).
  let apres: Snapshot['db'] | null = null;
  if (!SANS_VALIDATION_MOCK.has(routeCle)) {
    apres = structuredClone(snap.db);
    const verdict = executer(apres);
    if (verdict.status >= 400) return verdict;
  }

  try {
    return await ecriture({
      client,
      snap,
      apres,
      params: match.params,
      body: asBody(req.body ?? {}),
      relire,
    });
  } finally {
    cache.invalider();
  }
}

/**
 * Le backend a deux routes de connexion : adhérent, puis administrateur.
 * Les messages sont ceux du contrat.
 */
async function connexion(
  client: BackendClient,
  email: string,
  motDePasse: string,
): Promise<TokenResponse> {
  const identifiants = { email, password: motDePasse };
  let tokens: TokensBackend;
  try {
    try {
      tokens = await client.post<TokensBackend>('/auth/adherent/login', identifiants, false);
    } catch (e) {
      if (!(e instanceof BackendError && e.status === 403 && e.detail === DETAIL_MAUVAIS_ESPACE))
        throw e;
      tokens = await client.post<TokensBackend>('/auth/admin/login', identifiants, false);
    }
  } catch (e) {
    if (e instanceof BackendError && (e.status === 401 || e.status === 422)) {
      throw erreur(401, 'E-mail ou mot de passe incorrect');
    }
    if (e instanceof BackendError && e.status === 403) {
      throw erreur(403, 'Ce compte a été désactivé. Contactez la bibliothèque.');
    }
    throw e;
  }
  client.ouvrirSession(tokens);
  const moi = await client.get<UtilisateurBackend>('/compte/moi');
  return {
    access_token: tokens.access_token,
    token_type: 'bearer',
    utilisateur: versUtilisateur(moi),
  };
}
