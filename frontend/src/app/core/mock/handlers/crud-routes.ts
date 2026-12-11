import { requireAdmin } from '../mock-auth';
import { MockDb } from '../mock-db.model';
import { created, MockRoute, noContent, notFound, ok, route } from '../mock-router';
import {
  asBody,
  Body,
  matchesSearch,
  nextId,
  paginate,
  pathId,
  qString,
  sortBy,
} from '../mock-utils';

/** Configuration d'une ressource simple (table plate, identifiant numérique). */
export interface CrudConfig<T> {
  /** Chemins issus de API_PATHS, ex. { liste: '/auteurs', detail: '/auteurs/:id' }. */
  paths: { liste: string; detail: string };
  table: (db: MockDb) => T[];
  id: (row: T) => number;
  /** Message 404, ex. « Auteur introuvable ». */
  introuvable: string;
  /** Textes sur lesquels porte la recherche ?q=. */
  recherche: (row: T) => string[];
  /** Champs triables (?tri=nom ou ?tri=-nom). */
  tris: Record<string, (row: T) => string | number | null>;
  triDefaut: string;
  /** Valide le corps et construit la ligne (idActuel défini lors d'une modification). */
  lire: (body: Body, db: MockDb, id: number, idActuel?: number) => T;
  /** Vérifie qu'une suppression est possible (lève une 409 sinon). */
  avantSuppression?: (db: MockDb, id: number) => void;
}

/**
 * Moteur CRUD générique : GET liste (recherche, tri, pagination), GET détail,
 * POST, PUT et DELETE. Lecture publique, écriture réservée aux administrateurs.
 */
export function crudRoutes<T>(cfg: CrudConfig<T>): MockRoute[] {
  const trouver = (db: MockDb, id: number) => {
    const row = cfg.table(db).find((r) => cfg.id(r) === id);
    if (!row) throw notFound(cfg.introuvable);
    return row;
  };

  return [
    route('GET', cfg.paths.liste, ({ db, query }) => {
      const q = qString(query, 'q');
      const rows = cfg.table(db).filter((r) => matchesSearch(q, ...cfg.recherche(r)));
      return ok(paginate(sortBy(rows, qString(query, 'tri'), cfg.tris, cfg.triDefaut), query));
    }),

    route('GET', cfg.paths.detail, ({ db, params }) => ok(trouver(db, pathId(params)))),

    route('POST', cfg.paths.liste, (ctx) => {
      requireAdmin(ctx);
      const table = cfg.table(ctx.db);
      const row = cfg.lire(asBody(ctx.body), ctx.db, nextId(table, cfg.id));
      table.push(row);
      return created(row);
    }),

    route('PUT', cfg.paths.detail, (ctx) => {
      requireAdmin(ctx);
      const id = pathId(ctx.params);
      const existant = trouver(ctx.db, id);
      const maj = cfg.lire(asBody(ctx.body), ctx.db, id, id);
      Object.assign(existant as object, maj);
      return ok(existant);
    }),

    route('DELETE', cfg.paths.detail, (ctx) => {
      requireAdmin(ctx);
      const id = pathId(ctx.params);
      const table = cfg.table(ctx.db);
      trouver(ctx.db, id);
      cfg.avantSuppression?.(ctx.db, id);
      table.splice(
        table.findIndex((r) => cfg.id(r) === id),
        1,
      );
      return noContent();
    }),
  ];
}
