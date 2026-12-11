import { Injectable, Provider } from '@angular/core';
import { MatPaginatorIntl } from '@angular/material/paginator';

/** Libellés français du paginator Material. */
@Injectable()
export class PaginatorIntlFr extends MatPaginatorIntl {
  override itemsPerPageLabel = 'Par page';
  override nextPageLabel = 'Page suivante';
  override previousPageLabel = 'Page précédente';
  override firstPageLabel = 'Première page';
  override lastPageLabel = 'Dernière page';
  override getRangeLabel = (page: number, pageSize: number, length: number): string => {
    if (length === 0) return '0 sur 0';
    const debut = page * pageSize + 1;
    const fin = Math.min(length, (page + 1) * pageSize);
    return `${debut} – ${fin} sur ${length}`;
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
