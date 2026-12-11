import { Routes } from '@angular/router';
import { environment } from '../../../environments/environment';

export default [
  {
    path: '',
    pathMatch: 'full',
    title: 'Accueil',
    loadComponent: () => import('./home/home-page').then((m) => m.HomePage),
  },
  // Vitrine du design system : outil de développement, absente du build de production.
  ...(environment.production
    ? []
    : [
        {
          path: 'design',
          title: 'Design system',
          loadComponent: () => import('./styleguide/styleguide-page').then((m) => m.StyleguidePage),
        },
      ]),
] satisfies Routes;
