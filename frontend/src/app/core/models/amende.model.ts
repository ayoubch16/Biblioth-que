import { IsoDate, LivreResume, PageParams, UtilisateurResume } from './common.model';

export interface Amende {
  id_amende: number;
  montant: number;
  payee: boolean;
  id_emprunt: number;
  /** Rappel de l'emprunt concerné. */
  emprunt: {
    code_barre: string;
    date_emprunt: IsoDate;
    date_retour_prevue: IsoDate;
    date_retour_effective: IsoDate | null;
    livre: LivreResume;
  };
  utilisateur: UtilisateurResume;
}

/** Paramètres de GET /amendes (admin). */
export interface AmendeFiltres extends PageParams {
  payee?: boolean;
  utilisateur?: number;
  /** Recherche : titre, code-barres, nom ou e-mail de l'adhérent. */
  q?: string;
}
