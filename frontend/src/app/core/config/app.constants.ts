/** Constantes métier et techniques partagées par toute l'application. */

/** Nom affiché de la bibliothèque. */
export const APP_NAME = 'Ex Libris';

/** Durée par défaut d'un emprunt, en jours (date_retour_prevue = date_emprunt + 28 j). */
export const DUREE_EMPRUNT_JOURS = 28;

/** Montant de l'amende par jour de retard, en dirhams. */
export const AMENDE_PAR_JOUR = 5;

/** Code ISO de la devise utilisée pour les prix et les amendes. */
export const DEVISE = 'MAD';

/** Symbole affiché après les montants, ex. « 120 DH ». */
export const DEVISE_SYMBOLE = 'DH';

/** Taille de page par défaut pour les listes paginées. */
export const PAGE_SIZE_DEFAUT = 12;

/** Clés utilisées dans le localStorage. */
export const STORAGE_KEYS = {
  theme: 'bib.theme',
  session: 'bib.session',
  mockDb: 'bib.mock-db',
  /** Jetons du vrai backend (access + refresh), gérés par l'adaptateur core/backend. */
  backendSession: 'bib.backend-session',
  /** Photos de profil gardées dans le navigateur (le backend n'accepte que 500 caractères). */
  photos: 'bib.photos',
} as const;
