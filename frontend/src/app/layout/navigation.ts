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
  { label: 'Accueil', route: '/', icon: 'home', exact: true },
  { label: 'Catalogue', route: '/catalogue', icon: 'menu_book' },
];

/** Navigation de l'espace adhérent. */
export const ADHERENT_NAV: readonly NavItem[] = [
  { label: 'Tableau de bord', route: '/espace', icon: 'space_dashboard', exact: true },
  { label: 'Mes emprunts', route: '/espace/emprunts', icon: 'library_books' },
  { label: 'Mes réservations', route: '/espace/reservations', icon: 'bookmark' },
  { label: 'Panier', route: '/espace/panier', icon: 'shopping_bag' },
  { label: 'Mes commandes', route: '/espace/commandes', icon: 'receipt_long' },
  { label: 'Mes amendes', route: '/espace/amendes', icon: 'payments' },
  { label: 'Mon profil', route: '/espace/profil', icon: 'person' },
];

/** Groupes de la sidenav admin. */
export interface NavGroup {
  titre: string;
  items: readonly NavItem[];
}

export const ADMIN_NAV: readonly NavGroup[] = [
  {
    titre: 'Pilotage',
    items: [{ label: 'Tableau de bord', route: '/admin', icon: 'monitoring', exact: true }],
  },
  {
    titre: 'Catalogue',
    items: [
      { label: 'Livres', route: '/admin/livres', icon: 'menu_book' },
      { label: 'Auteurs', route: '/admin/auteurs', icon: 'history_edu' },
      { label: 'Éditeurs', route: '/admin/editeurs', icon: 'domain' },
      { label: 'Catégories', route: '/admin/categories', icon: 'category' },
      { label: 'Inventaire', route: '/admin/inventaire', icon: 'inventory_2' },
    ],
  },
  {
    titre: 'Circulation',
    items: [
      { label: 'Prêts & retours', route: '/admin/prets', icon: 'swap_horiz' },
      { label: 'Réservations', route: '/admin/reservations', icon: 'bookmark' },
      { label: 'Amendes', route: '/admin/amendes', icon: 'payments' },
    ],
  },
  {
    titre: 'Boutique & comptes',
    items: [
      { label: 'Commandes', route: '/admin/commandes', icon: 'receipt_long' },
      { label: 'Utilisateurs', route: '/admin/utilisateurs', icon: 'group' },
    ],
  },
];
