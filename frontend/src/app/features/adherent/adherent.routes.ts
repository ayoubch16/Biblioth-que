import { Routes } from '@angular/router';

/** Espace adhérent (protégé par adherentGuard dans app.routes.ts). */
export default [
  {
    path: '',
    title: 'Tableau de bord',
    loadComponent: () => import('./dashboard/dashboard-page').then((m) => m.DashboardPage),
  },
  {
    path: 'emprunts',
    title: 'Mes emprunts',
    loadComponent: () => import('./emprunts/emprunts-page').then((m) => m.EmpruntsPage),
  },
  {
    path: 'reservations',
    title: 'Mes réservations',
    loadComponent: () => import('./reservations/reservations-page').then((m) => m.ReservationsPage),
  },
  {
    path: 'panier',
    title: 'Mon panier',
    loadComponent: () => import('./panier/panier-page').then((m) => m.PanierPage),
  },
  {
    path: 'commandes',
    title: 'Mes commandes',
    loadComponent: () => import('./commandes/commandes-page').then((m) => m.CommandesPage),
  },
  {
    path: 'commandes/:id',
    title: 'Détail de la commande',
    loadComponent: () =>
      import('./commande-detail/commande-detail-page').then((m) => m.CommandeDetailPage),
  },
  {
    path: 'amendes',
    title: 'Mes amendes',
    loadComponent: () => import('./amendes/amendes-page').then((m) => m.AmendesPage),
  },
  {
    path: 'profil',
    title: 'Mon profil',
    loadComponent: () => import('./profil/profil-page').then((m) => m.ProfilPage),
  },
] satisfies Routes;
