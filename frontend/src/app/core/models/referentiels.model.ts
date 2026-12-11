/** Référentiels du catalogue : auteurs, éditeurs, catégories. */

export interface Auteur {
  id_auteur: number;
  nom: string;
  prenom: string;
  nationalite: string | null;
}
export type AuteurCreate = Omit<Auteur, 'id_auteur'>;

export interface Editeur {
  id_editeur: number;
  nom: string;
  pays: string | null;
}
export type EditeurCreate = Omit<Editeur, 'id_editeur'>;

export interface Categorie {
  id_categorie: number;
  /** Unique. */
  nom: string;
}
export type CategorieCreate = Omit<Categorie, 'id_categorie'>;
