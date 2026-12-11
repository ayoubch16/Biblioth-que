import { IsoDateTime, LivreResume, PageParams, UtilisateurResume } from './common.model';

export const STATUTS_COMMANDE = ['en_attente', 'payee', 'expediee', 'livree', 'annulee'] as const;
export type StatutCommande = (typeof STATUTS_COMMANDE)[number];

/** Association ACHETER. Le prix est copié au moment de l'achat. */
export interface LigneCommande {
  id_commande: number;
  id_livre: number;
  quantite: number;
  prix_unitaire: number;
  livre: LivreResume;
}

export interface Commande {
  id_commande: number;
  date_commande: IsoDateTime;
  statut: StatutCommande;
  /** Somme des quantite × prix_unitaire. */
  montant_total: number;
  id_utilisateur: number;
  utilisateur: UtilisateurResume;
  /** Au moins une ligne. */
  lignes: LigneCommande[];
}

/** PATCH /commandes/{id}/statut */
export interface CommandeStatutUpdate {
  statut: StatutCommande;
}

/** Paramètres de GET /commandes (admin). */
export interface CommandeFiltres extends PageParams {
  statut?: StatutCommande;
  utilisateur?: number;
  /** Recherche : n° de commande, nom ou e-mail du client. */
  q?: string;
}
