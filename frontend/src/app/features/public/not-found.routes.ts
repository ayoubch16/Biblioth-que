import { Routes } from '@angular/router';

export default [
  {
    path: '',
    title: 'Page introuvable',
    loadComponent: () => import('./not-found/not-found-page').then((m) => m.NotFoundPage),
  },
] satisfies Routes;
