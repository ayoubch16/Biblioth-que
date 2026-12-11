import { HttpParams } from '@angular/common/http';
import { IsoDate, IsoDateTime, Page } from '../models';
import { badRequest, MockHttpError, notFound } from './mock-router';

// =============================================================================
//  DATES (heure locale du navigateur)
// =============================================================================
const pad = (n: number) => String(n).padStart(2, '0');
const formatDate = (d: Date): IsoDate =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Date du jour, ex. "2026-12-09". */
export const today = (): IsoDate => formatDate(new Date());

/** Date-heure courante sans fuseau, ex. "2026-12-09T14:30:00". */
export const now = (): IsoDateTime => {
  const d = new Date();
  return `${formatDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

/** Ajoute `jours` à une date ISO (conserve la partie heure si présente). */
export function addDays(iso: string, jours: number): string {
  const [date, heure] = iso.split('T');
  const [y, m, d] = date.split('-').map(Number);
  const res = formatDate(new Date(y, m - 1, d + jours));
  return heure ? `${res}T${heure}` : res;
}

/** Nombre de jours de `a` à `b` (positif si b est après a). */
export function diffDays(a: string, b: string): number {
  const toUtc = (iso: string) => {
    const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(b) - toUtc(a)) / 86_400_000);
}

export const isIsoDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);

// =============================================================================
//  TEXTE
// =============================================================================
/** Minuscules sans accents, pour une recherche tolérante (« etranger » trouve « Étranger »). */
export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

/** true si le terme de recherche est vide ou contenu dans l'un des textes. */
export function matchesSearch(q: string | null, ...textes: (string | null | undefined)[]): boolean {
  if (!q) return true;
  const terme = normalize(q);
  return textes.some((t) => t != null && normalize(t).includes(terme));
}

// =============================================================================
//  PARAMÈTRES DE REQUÊTE
// =============================================================================
export const qString = (query: HttpParams, key: string): string | null =>
  query.get(key)?.trim() || null;

export function qInt(query: HttpParams, key: string): number | null {
  const v = query.get(key);
  if (v === null || v === '') return null;
  const n = Number(v);
  if (!Number.isInteger(n)) throw badRequest(`Le paramètre « ${key} » doit être un entier`);
  return n;
}

export function qBool(query: HttpParams, key: string): boolean | null {
  const v = query.get(key);
  if (v === null || v === '') return null;
  if (v === 'true' || v === '1') return true;
  if (v === 'false' || v === '0') return false;
  throw badRequest(`Le paramètre « ${key} » doit être un booléen`);
}

/** Lit un paramètre de chemin numérique (404 s'il n'est pas valide). */
export function pathId(params: Readonly<Record<string, string>>, key = 'id'): number {
  const n = Number(params[key]);
  if (!Number.isInteger(n)) throw notFound('Ressource introuvable');
  return n;
}

// =============================================================================
//  PAGINATION ET TRI
// =============================================================================
export const PAGE_SIZE_API = 20;

/** Découpe une liste au format paginé FastAPI ({ items, total, page, size }). */
export function paginate<T>(items: readonly T[], query: HttpParams): Page<T> {
  const page = qInt(query, 'page') ?? 1;
  const size = qInt(query, 'size') ?? PAGE_SIZE_API;
  if (page < 1 || size < 1) throw badRequest('Les paramètres page et size doivent être ≥ 1');
  const start = (page - 1) * size;
  return { items: items.slice(start, start + size), total: items.length, page, size };
}

type Cle = string | number | null;

/**
 * Trie selon le paramètre `tri` (ex. "titre" ou "-annee_publication").
 * Seuls les champs déclarés dans `champs` sont autorisés.
 */
export function sortBy<T>(
  items: T[],
  tri: string | null,
  champs: Record<string, (x: T) => Cle>,
  defaut: string,
): T[] {
  const valeur = tri ?? defaut;
  const desc = valeur.startsWith('-');
  const champ = desc ? valeur.slice(1) : valeur;
  const getter = champs[champ];
  if (!getter) throw badRequest(`Tri impossible sur « ${champ} »`);
  const sens = desc ? -1 : 1;
  return [...items].sort((a, b) => {
    const va = getter(a);
    const vb = getter(b);
    if (va === vb) return 0;
    if (va === null) return 1; // les valeurs nulles en dernier
    if (vb === null) return -1;
    const cmp =
      typeof va === 'string' && typeof vb === 'string'
        ? va.localeCompare(vb, 'fr', { sensitivity: 'base' })
        : va < vb
          ? -1
          : 1;
    return cmp * sens;
  });
}

// =============================================================================
//  LECTURE ET VALIDATION DU CORPS DE REQUÊTE
// =============================================================================
export type Body = Record<string, unknown>;

export function asBody(body: unknown): Body {
  if (body && typeof body === 'object' && !Array.isArray(body)) return body as Body;
  throw badRequest('Corps de requête JSON attendu');
}

const estVide = (v: unknown) => v === undefined || v === null || v === '';

export function requiredString(b: Body, key: string, label: string): string {
  const v = b[key];
  if (typeof v !== 'string' || v.trim() === '') {
    throw badRequest(`Le champ « ${label} » est obligatoire`);
  }
  return v.trim();
}

export function optionalString(b: Body, key: string, label: string): string | null {
  const v = b[key];
  if (estVide(v)) return null;
  if (typeof v !== 'string') throw badRequest(`Le champ « ${label} » doit être un texte`);
  return v.trim() || null;
}

interface BornesNombre {
  min?: number;
  max?: number;
  entier?: boolean;
}

function verifierNombre(v: unknown, label: string, bornes: BornesNombre): number {
  if (typeof v !== 'number' || Number.isNaN(v)) {
    throw badRequest(`Le champ « ${label} » doit être un nombre`);
  }
  if (bornes.entier && !Number.isInteger(v)) {
    throw badRequest(`Le champ « ${label} » doit être un entier`);
  }
  if (bornes.min !== undefined && v < bornes.min) {
    throw badRequest(`Le champ « ${label} » doit être ≥ ${bornes.min}`);
  }
  if (bornes.max !== undefined && v > bornes.max) {
    throw badRequest(`Le champ « ${label} » doit être ≤ ${bornes.max}`);
  }
  return v;
}

export function requiredNumber(b: Body, key: string, label: string, bornes: BornesNombre = {}) {
  if (estVide(b[key])) throw badRequest(`Le champ « ${label} » est obligatoire`);
  return verifierNombre(b[key], label, bornes);
}

export function optionalNumber(
  b: Body,
  key: string,
  label: string,
  bornes: BornesNombre = {},
): number | null {
  return estVide(b[key]) ? null : verifierNombre(b[key], label, bornes);
}

export function requiredEnum<T extends string>(
  b: Body,
  key: string,
  label: string,
  valeurs: readonly T[],
): T {
  const v = b[key];
  if (typeof v !== 'string' || !(valeurs as readonly string[]).includes(v)) {
    throw badRequest(`Le champ « ${label} » doit valoir : ${valeurs.join(', ')}`);
  }
  return v as T;
}

export function optionalEnum<T extends string>(
  b: Body,
  key: string,
  label: string,
  valeurs: readonly T[],
): T | null {
  return estVide(b[key]) ? null : requiredEnum(b, key, label, valeurs);
}

export function optionalDate(b: Body, key: string, label: string): IsoDate | null {
  const v = optionalString(b, key, label);
  if (v !== null && !isIsoDate(v))
    throw badRequest(`Le champ « ${label} » doit être une date AAAA-MM-JJ`);
  return v;
}

export function intArray(b: Body, key: string, label: string): number[] {
  const v = b[key];
  if (!Array.isArray(v) || !v.every((x) => Number.isInteger(x))) {
    throw badRequest(`Le champ « ${label} » doit être une liste d'identifiants`);
  }
  return [...new Set(v as number[])];
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function requiredEmail(b: Body, key = 'email'): string {
  const v = requiredString(b, key, 'e-mail').toLowerCase();
  if (!EMAIL_RE.test(v)) throw badRequest('Adresse e-mail invalide');
  return v;
}

// =============================================================================
//  DIVERS
// =============================================================================
/** Prochain identifiant numérique d'une table (équivalent AUTO_INCREMENT). */
export function nextId<T>(rows: readonly T[], id: (row: T) => number): number {
  return rows.reduce((max, r) => Math.max(max, id(r)), 0) + 1;
}

/** Retourne la valeur ou lève une 404 avec le message donné. */
export function orNotFound<T>(value: T | undefined | null, detail: string): T {
  if (value === undefined || value === null) throw notFound(detail);
  return value;
}

/** Signale une incohérence interne du jeu de données (erreur 500). */
export function integrity<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new MockHttpError(500, `Donnée de démo incohérente : ${what}`);
  return value;
}
