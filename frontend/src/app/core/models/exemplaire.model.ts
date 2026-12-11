import { LivreResume, PageParams } from './common.model';

export const ETATS_EXEMPLAIRE = ['neuf', 'bon', 'use', 'abime'] as const;
export type EtatExemplaire = (typeof ETATS_EXEMPLAIRE)[number];

export const STATUTS_EXEMPLAIRE = ['disponible', 'emprunte', 'reserve', 'perdu'] as const;
export type StatutExemplaire = (typeof STATUTS_EXEMPLAIRE)[number];

export interface Exemplaire {
  /** Identifiant (texte), ex. "BIB-004-02". */
  code_barre: string;
  etat: EtatExemplaire;
  statut: StatutExemplaire;
  id_livre: number;
  livre: LivreResume;
}

/** POST /exemplaires */
export interface ExemplaireCreate {
  code_barre: string;
  etat: EtatExemplaire;
  id_livre: number;
  /** « disponible » par défaut. */
  statut?: StatutExemplaire;
}

/** PATCH /exemplaires/{code_barre} */
export interface ExemplaireUpdate {
  etat?: EtatExemplaire;
  statut?: StatutExemplaire;
}

/** Paramètres de GET /exemplaires. */
export interface ExemplaireFiltres extends PageParams {
  livre?: number;
  statut?: StatutExemplaire;
  etat?: EtatExemplaire;
  q?: string;
}
