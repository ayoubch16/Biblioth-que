import { Injectable, Provider, effect, inject } from '@angular/core';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { LangueService, traduire } from '../../core/i18n/langue.service';

/** Libellés du paginator Material, en français ou en arabe selon la langue affichée. */
@Injectable()
export class PaginatorIntlFr extends MatPaginatorIntl {
  private readonly langue = inject(LangueService);

  constructor() {
    super();
    effect(() => {
      this.langue.langue();
      this.appliquerLibelles();
    });
  }

  private appliquerLibelles(): void {
    this.itemsPerPageLabel = traduire('Par page');
    this.nextPageLabel = traduire('Page suivante');
    this.previousPageLabel = traduire('Page précédente');
    this.firstPageLabel = traduire('Première page');
    this.lastPageLabel = traduire('Dernière page');
    this.changes.next();
  }

  override getRangeLabel = (page: number, pageSize: number, length: number): string => {
    const sur = traduire('sur');
    if (length === 0) return `0 ${sur} 0`;
    const debut = page * pageSize + 1;
    const fin = Math.min(length, (page + 1) * pageSize);
    return `${debut} – ${fin} ${sur} ${length}`;
  };
}

/**
 * À déclarer dans les « providers » des routes qui utilisent un paginator
 * (et non dans app.config) pour ne pas alourdir le bundle initial.
 */
export const providePaginatorFr = (): Provider => ({
  provide: MatPaginatorIntl,
  useClass: PaginatorIntlFr,
});
