/** Types communs à toutes les ressources de l'API. */

/** Date ISO sans heure, ex. "2026-12-09". */
export type IsoDate = string;

/** Date-heure ISO, ex. "2026-12-09T14:30:00". */
export type IsoDateTime = string;

/** Réponse paginée, format renvoyé par FastAPI pour les listes. */
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
}

/** Paramètres de pagination communs. */
export interface PageParams {
  page?: number;
  size?: number;
}

/** Corps d'une erreur HTTP renvoyée par FastAPI (HTTPException). */
export interface ApiErrorBody {
  detail: string;
}

/** Version courte d'un livre, intégrée dans les autres ressources (emprunt, panier…). */
export interface LivreResume {
  id_livre: number;
  titre: string;
  isbn: string;
  id_categorie: number | null;
  /** Noms complets des auteurs, ex. ["Albert Camus"]. */
  auteurs: string[];
  /** Version arabe du titre (facultative). */
  titre_ar?: string | null;
  /** Noms complets des auteurs en arabe, dans le même ordre que `auteurs`. */
  auteurs_ar?: string[];
}

/** Version courte d'un utilisateur, intégrée dans les autres ressources. */
export interface UtilisateurResume {
  id_utilisateur: number;
  nom: string;
  prenom: string;
  email: string;
}
