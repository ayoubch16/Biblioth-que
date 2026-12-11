import { IsoDate, LivreResume } from './common.model';
import { Commande } from './commande.model';
import { Reservation } from './reservation.model';

export const STATUTS_PANIER = ['actif', 'valide', 'abandonne'] as const;
export type StatutPanier = (typeof STATUTS_PANIER)[number];

export const TYPES_ACTION = ['reservation', 'achat'] as const;
export type TypeAction = (typeof TYPES_ACTION)[number];

/** Association CONTENIR : un livre n'apparaît qu'une fois par panier. */
export interface LignePanier {
  id_panier: number;
  id_livre: number;
  type_action: TypeAction;
  /** Toujours 1 pour une réservation. */
  quantite: number;
  livre: LivreResume & { prix_vente: number | null; stock_vente: number };
  /** quantite × prix_vente pour un achat, 0 pour une réservation. */
  sous_total: number;
}

export interface Panier {
  id_panier: number;
  statut: StatutPanier;
  date_creation: IsoDate;
  id_utilisateur: number;
  lignes: LignePanier[];
  /** Total des lignes « achat ». */
  total: number;
}

/** POST /panier/lignes */
export interface LignePanierCreate {
  id_livre: number;
  type_action: TypeAction;
  quantite: number;
}

/** PATCH /panier/lignes/{id_livre} */
export interface LignePanierUpdate {
  quantite?: number;
  type_action?: TypeAction;
}

/** Réponse de POST /panier/valider. */
export interface ValidationPanier {
  panier: Panier;
  /** null si le panier ne contenait aucun achat. */
  commande: Commande | null;
  reservations: Reservation[];
}
