import { Amende } from './amende.model';
import { IsoDate, LivreResume, PageParams, UtilisateurResume } from './common.model';

export interface Emprunt {
  id_emprunt: number;
  date_emprunt: IsoDate;
  /** ≥ date_emprunt, par défaut date_emprunt + 28 jours. */
  date_retour_prevue: IsoDate;
  /** null tant que l'exemplaire n'est pas rendu. */
  date_retour_effective: IsoDate | null;
  id_utilisateur: number;
  code_barre: string;
  livre: LivreResume;
  utilisateur: UtilisateurResume;
  /** Champs calculés par le backend à la date du jour. */
  en_retard: boolean;
  jours_retard: number;
}

/** POST /emprunts (admin). */
export interface EmpruntCreate {
  id_utilisateur: number;
  code_barre: string;
  /** Aujourd'hui par défaut. */
  date_emprunt?: IsoDate;
  /** date_emprunt + 28 jours par défaut. */
  date_retour_prevue?: IsoDate;
}

/** Réponse de POST /emprunts/{id}/retour : l'amende éventuelle est créée en cas de retard. */
export interface RetourEmprunt {
  emprunt: Emprunt;
  amende: Amende | null;
}

/** Paramètres de GET /emprunts (admin). */
export interface EmpruntFiltres extends PageParams {
  en_cours?: boolean;
  en_retard?: boolean;
  utilisateur?: number;
  /** Mois de début de l'emprunt, au format « YYYY-MM » (ex. « 2026-11 »). */
  mois?: string;
  /** Code-barres exact (retour au comptoir). */
  code_barre?: string;
  /** Recherche : titre, code-barres, nom ou e-mail de l'adhérent. */
  q?: string;
}
