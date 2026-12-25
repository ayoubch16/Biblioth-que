import { traduire } from '../core/i18n/langue.service';
/** Élément de navigation (menus, onglets, sidenav). */
export interface NavItem {
  label: string;
  route: string;
  /** Nom d'icône Material Symbols. */
  icon: string;
  /** true = actif uniquement sur la route exacte. */
  exact?: boolean;
}

/** Navigation de la partie publique. */
export const PUBLIC_NAV: readonly NavItem[] = [
  { get label() { return traduire('Accueil'); }, route: '/', icon: 'home', exact: true },
  { get label() { return traduire('Catalogue'); }, route: '/catalogue', icon: 'menu_book' },
];

/** Navigation de l'espace adhérent. */
export const ADHERENT_NAV: readonly NavItem[] = [
  { get label() { return traduire('Tableau de bord'); }, route: '/espace', icon: 'space_dashboard', exact: true },
  { get label() { return traduire('Mes emprunts'); }, route: '/espace/emprunts', icon: 'library_books' },
  { get label() { return traduire('Mes réservations'); }, route: '/espace/reservations', icon: 'bookmark' },
  { get label() { return traduire('Panier'); }, route: '/espace/panier', icon: 'shopping_bag' },
  { get label() { return traduire('Mes commandes'); }, route: '/espace/commandes', icon: 'receipt_long' },
  { get label() { return traduire('Mes amendes'); }, route: '/espace/amendes', icon: 'payments' },
  { get label() { return traduire('Mon profil'); }, route: '/espace/profil', icon: 'person' },
];

/** Groupes de la sidenav admin. */
export interface NavGroup {
  titre: string;
  items: readonly NavItem[];
}

export const ADMIN_NAV: readonly NavGroup[] = [
  {
    titre: 'Pilotage',
    items: [{ get label() { return traduire('Tableau de bord'); }, route: '/admin', icon: 'monitoring', exact: true }],
  },
  {
    titre: 'Catalogue',
    items: [
      { get label() { return traduire('Livres'); }, route: '/admin/livres', icon: 'menu_book' },
      { get label() { return traduire('Auteurs'); }, route: '/admin/auteurs', icon: 'history_edu' },
      { get label() { return traduire('Éditeurs'); }, route: '/admin/editeurs', icon: 'domain' },
      { get label() { return traduire('Catégories'); }, route: '/admin/categories', icon: 'category' },
      { get label() { return traduire('Inventaire'); }, route: '/admin/inventaire', icon: 'inventory_2' },
    ],
  },
  {
    titre: 'Circulation',
    items: [
      { get label() { return traduire('Prêts & retours'); }, route: '/admin/prets', icon: 'swap_horiz' },
      { get label() { return traduire('Réservations'); }, route: '/admin/reservations', icon: 'bookmark' },
      { get label() { return traduire('Amendes'); }, route: '/admin/amendes', icon: 'payments' },
    ],
  },
  {
    titre: 'Boutique & comptes',
    items: [
      { get label() { return traduire('Commandes'); }, route: '/admin/commandes', icon: 'receipt_long' },
      { get label() { return traduire('Utilisateurs'); }, route: '/admin/utilisateurs', icon: 'group' },
    ],
  },
];
