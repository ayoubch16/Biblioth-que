import { PageParams } from './common.model';
import { Auteur, Categorie, Editeur } from './referentiels.model';

/** Champs saisis par l'administrateur, communs à la création et à la lecture. */
interface LivreChamps {
  /** Unique. */
  isbn: string;
  titre: string;
  /** Version arabe (facultative). */
  titre_ar?: string | null;
  description: string | null;
  /** Version arabe (facultative). */
  description_ar?: string | null;
  annee_publication: number | null;
  /** null = livre non proposé à la vente. */
  prix_vente: number | null;
  stock_vente: number;
  id_editeur: number | null;
  id_categorie: number | null;
}

/**
 * Livre tel que renvoyé par l'API (schéma de réponse « enrichi ») :
 * relations résolues en objets et disponibilité calculée.
 */
export interface Livre extends LivreChamps {
  id_livre: number;
  /** Nombre total d'exemplaires (tenu à jour par le backend). */
  quantite_totale: number;
  editeur: Editeur | null;
  categorie: Categorie | null;
  auteurs: Auteur[];
  /**
   * Exemplaires au statut « disponible ».
   * null = inconnu : le vrai backend ne montre pas les exemplaires aux visiteurs non connectés.
   */
  nb_exemplaires_disponibles: number | null;
}

/** POST /livres et PUT /livres/{id}. */
export interface LivreCreate extends LivreChamps {
  /** Ids des auteurs, au moins 1. */
  auteurs: number[];
}

/** Paramètres de GET /livres. */
export interface LivreFiltres extends PageParams {
  /** Recherche plein texte : titre, ISBN, nom d'auteur. */
  q?: string;
  categorie?: number;
  auteur?: number;
  editeur?: number;
  /** true = au moins un exemplaire disponible. */
  disponible?: boolean;
  /** true = prix_vente non nul et stock > 0. */
  en_vente?: boolean;
  /** Champ de tri, préfixé par « - » pour un tri décroissant (ex. "-annee_publication"). */
  tri?: string;
}
