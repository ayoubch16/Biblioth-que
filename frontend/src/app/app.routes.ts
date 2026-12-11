import { Routes } from '@angular/router';
import { adherentGuard, adminGuard } from './core/guards/auth.guards';

/**
 * Routes racines : trois layouts, chacun chargé à la demande (lazy loading).
 * - /        : partie publique (accueil, catalogue, connexion, inscription)
 * - /espace  : espace adhérent (adherentGuard)
 * - /admin   : espace administrateur (adminGuard)
 */
export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./layout/public-layout/public-layout').then((m) => m.PublicLayout),
    children: [
      { path: '', loadChildren: () => import('./features/public/public.routes') },
      { path: 'catalogue', loadChildren: () => import('./features/catalogue/catalogue.routes') },
      { path: '', loadChildren: () => import('./features/auth/auth.routes') },
    ],
  },
  {
    path: 'espace',
    canActivate: [adherentGuard],
    loadComponent: () =>
      import('./layout/adherent-layout/adherent-layout').then((m) => m.AdherentLayout),
    loadChildren: () => import('./features/adherent/adherent.routes'),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./layout/admin-layout/admin-layout').then((m) => m.AdminLayout),
    loadChildren: () => import('./features/admin/admin.routes'),
  },
  {
    path: '**',
    loadComponent: () => import('./layout/public-layout/public-layout').then((m) => m.PublicLayout),
    loadChildren: () => import('./features/public/not-found.routes'),
  },
];
