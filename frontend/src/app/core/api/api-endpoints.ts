import { environment } from '../../../environments/environment';

/**
 * SOURCE UNIQUE DES ENDPOINTS DE L'API.
 *
 * Les chemins sont relatifs à environment.apiUrl. Les segments « :param »
 * sont remplacés par apiUrl(). Ces mêmes chemins sont utilisés par les
 * services ET par le faux backend (core/mock) : si le backend FastAPI utilise
 * d'autres noms, il suffit de modifier ce fichier.
 */
export const API_PATHS = {
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    me: '/auth/me',
  },
  livres: {
    liste: '/livres',
    detail: '/livres/:id',
    recommandations: '/livres/:id/recommandations',
  },
  recommandations: {
    moi: '/recommandations/moi',
  },
  auteurs: {
    liste: '/auteurs',
    detail: '/auteurs/:id',
  },
  editeurs: {
    liste: '/editeurs',
    detail: '/editeurs/:id',
  },
  categories: {
    liste: '/categories',
    detail: '/categories/:id',
  },
  exemplaires: {
    liste: '/exemplaires',
    detail: '/exemplaires/:code_barre',
  },
  emprunts: {
    liste: '/emprunts',
    moi: '/emprunts/moi',
    retour: '/emprunts/:id/retour',
  },
  reservations: {
    liste: '/reservations',
    moi: '/reservations/moi',
    detail: '/reservations/:id_utilisateur/:id_livre',
  },
  amendes: {
    liste: '/amendes',
    moi: '/amendes/moi',
    payer: '/amendes/:id/payer',
  },
  panier: {
    panier: '/panier',
    lignes: '/panier/lignes',
    ligne: '/panier/lignes/:id_livre',
    valider: '/panier/valider',
  },
  commandes: {
    liste: '/commandes',
    moi: '/commandes/moi',
    detail: '/commandes/:id',
    statut: '/commandes/:id/statut',
  },
  utilisateurs: {
    liste: '/utilisateurs',
    moi: '/utilisateurs/moi',
    detail: '/utilisateurs/:id',
    activer: '/utilisateurs/:id/activer',
    desactiver: '/utilisateurs/:id/desactiver',
  },
  stats: {
    dashboard: '/stats/dashboard',
  },
} as const;

/** Extrait les noms de paramètres d'un chemin : '/a/:id/b/:x' → 'id' | 'x'. */
type PathParams<P extends string> = P extends `${string}:${infer Param}/${infer Rest}`
  ? Param | PathParams<`/${Rest}`>
  : P extends `${string}:${infer Param}`
    ? Param
    : never;

type PathArgs<P extends string> = [PathParams<P>] extends [never]
  ? []
  : [params: Record<PathParams<P>, string | number>];

/**
 * Construit l'URL complète d'un endpoint, avec vérification des paramètres à la compilation.
 * @example apiUrl(API_PATHS.livres.detail, { id: 4 }) → '/api/livres/4'
 */
export function apiUrl<P extends string>(path: P, ...args: PathArgs<P>): string {
  const params: Record<string, string | number> = args[0] ?? {};
  const resolved = path.replace(/:(\w+)/g, (_, key: string) =>
    encodeURIComponent(String(params[key])),
  );
  return `${environment.apiUrl}${resolved}`;
}
