import { traduire } from '../../core/i18n/langue.service';
import { Routes } from '@angular/router';
import { providePaginatorFr } from '../../shared/utils/paginator-intl';
import { AUTEURS, CATEGORIES, EDITEURS } from './referentiels/referentiel.config';

const referentielPage = () =>
  import('./referentiels/referentiel-page').then((m) => m.ReferentielPage);

/** Espace administrateur (protégé par adminGuard dans app.routes.ts). */
export default [
  {
    path: '',
    // Fourni ici (et non dans app.config) pour ne pas alourdir le bundle initial
    providers: [providePaginatorFr()],
    children: [
      {
        path: '',
        title: 'Tableau de bord',
        loadComponent: () =>
          import('./dashboard/admin-dashboard-page').then((m) => m.AdminDashboardPage),
      },
      {
        path: 'livres',
        title: 'Livres',
        loadComponent: () => import('./livres/livres-admin-page').then((m) => m.LivresAdminPage),
      },
      {
        path: 'livres/:id/exemplaires',
        title: 'Exemplaires',
        loadComponent: () =>
          import('./exemplaires/exemplaires-page').then((m) => m.ExemplairesPage),
      },
      // Référentiels : une seule page générique, configurée par data.config
      {
        path: 'auteurs',
        title: 'Auteurs',
        loadComponent: referentielPage,
        data: { config: AUTEURS },
      },
      {
        path: 'editeurs',
        get title() { return traduire('Éditeurs'); },
        loadComponent: referentielPage,
        data: { config: EDITEURS },
      },
      {
        path: 'categories',
        get title() { return traduire('Catégories'); },
        loadComponent: referentielPage,
        data: { config: CATEGORIES },
      },
      {
        path: 'utilisateurs',
        title: 'Utilisateurs',
        loadComponent: () =>
          import('./utilisateurs/utilisateurs-page').then((m) => m.UtilisateursPage),
      },
      {
        path: 'inventaire',
        title: 'Inventaire',
        loadComponent: () => import('./inventaire/inventaire-page').then((m) => m.InventairePage),
      },
      // Circulation
      {
        path: 'prets',
        get title() { return traduire('Prêts & retours'); },
        loadComponent: () => import('./prets/prets-page').then((m) => m.PretsPage),
      },
      {
        path: 'reservations',
        title: 'Réservations',
        loadComponent: () =>
          import('./reservations/reservations-admin-page').then((m) => m.ReservationsAdminPage),
      },
      {
        path: 'amendes',
        title: 'Amendes',
        loadComponent: () => import('./amendes/amendes-admin-page').then((m) => m.AmendesAdminPage),
      },
      // Boutique
      {
        path: 'commandes',
        title: 'Commandes',
        loadComponent: () =>
          import('./commandes/commandes-admin-page').then((m) => m.CommandesAdminPage),
      },
      // Même page que pour les adhérents (informations, photo, mot de passe)
      {
        path: 'profil',
        title: 'Mon profil',
        loadComponent: () => import('../adherent/profil/profil-page').then((m) => m.ProfilPage),
      },
    ],
  },
] satisfies Routes;
