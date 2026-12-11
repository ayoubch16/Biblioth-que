import { Routes } from '@angular/router';
import { providePaginatorFr } from '../../shared/utils/paginator-intl';

export default [
  {
    path: '',
    title: 'Catalogue',
    providers: [providePaginatorFr()],
    loadComponent: () => import('./catalogue-page/catalogue-page').then((m) => m.CataloguePage),
  },
  {
    path: ':id',
    title: 'Livre',
    loadComponent: () => import('./livre-detail/livre-detail-page').then((m) => m.LivreDetailPage),
  },
] satisfies Routes;
