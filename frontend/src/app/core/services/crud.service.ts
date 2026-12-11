import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { BehaviorSubject, Observable, map, shareReplay, switchMap, tap } from 'rxjs';
import { apiUrl } from '../api/api-endpoints';
import { toHttpParams } from '../api/http-params';
import { Page, PageParams } from '../models';

/** Chemins d'une ressource CRUD (issus de API_PATHS). */
export interface CrudPaths {
  liste: string;
  /** Doit contenir le paramètre « :id ». */
  detail: `${string}:id${string}`;
}

/**
 * Service CRUD générique pour les ressources simples à identifiant numérique.
 * Chaque service concret n'a qu'à déclarer ses chemins.
 */
export abstract class CrudService<T, TCreate, TFiltres extends PageParams = PageParams> {
  protected readonly http = inject(HttpClient);
  protected abstract readonly paths: CrudPaths;

  list(filtres?: TFiltres): Observable<Page<T>> {
    return this.http.get<Page<T>>(apiUrl(this.paths.liste), { params: toHttpParams(filtres) });
  }

  get(id: number): Observable<T> {
    return this.http.get<T>(this.detailUrl(id));
  }

  create(body: TCreate): Observable<T> {
    return this.http.post<T>(apiUrl(this.paths.liste), body);
  }

  update(id: number, body: TCreate): Observable<T> {
    return this.http.put<T>(this.detailUrl(id), body);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(this.detailUrl(id));
  }

  protected detailUrl(id: number): string {
    return apiUrl(this.paths.detail as '/:id', { id });
  }
}

/** Taille de page utilisée pour charger un référentiel complet. */
const TAILLE_REFERENTIEL = 1000;

/**
 * CRUD + cache pour les référentiels qui changent peu (auteurs, éditeurs, catégories).
 * `all$` est partagé (une seule requête pour toute l'application) et
 * rechargé automatiquement après chaque création, modification ou suppression.
 */
export abstract class CachedCrudService<T, TCreate> extends CrudService<T, TCreate> {
  private readonly refresh$ = new BehaviorSubject<void>(undefined);

  /** Liste complète, mise en cache. */
  readonly all$: Observable<T[]> = this.refresh$.pipe(
    switchMap(() => this.list({ size: TAILLE_REFERENTIEL }).pipe(map((p) => p.items))),
    shareReplay({ bufferSize: 1, refCount: false }),
  );

  /** Force le rechargement du cache. */
  invalidate(): void {
    this.refresh$.next();
  }

  override create(body: TCreate): Observable<T> {
    return super.create(body).pipe(tap(() => this.invalidate()));
  }

  override update(id: number, body: TCreate): Observable<T> {
    return super.update(id, body).pipe(tap(() => this.invalidate()));
  }

  override delete(id: number): Observable<void> {
    return super.delete(id).pipe(tap(() => this.invalidate()));
  }
}
