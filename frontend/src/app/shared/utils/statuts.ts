import {
  EtatExemplaire,
  StatutCommande,
  StatutExemplaire,
  StatutPanier,
  StatutReservation,
} from '../../core/models';

/** Tonalité visuelle d'un badge (couleurs définies dans les tokens). */
export type Ton = 'success' | 'info' | 'warning' | 'danger' | 'neutral' | 'primary';

export interface InfoStatut {
  libelle: string;
  ton: Ton;
  icone: string;
}

/** Libellés français et couleurs de tous les statuts de l'application. */
export const STATUT_EXEMPLAIRE: Record<StatutExemplaire, InfoStatut> = {
  disponible: { libelle: 'Disponible', ton: 'success', icone: 'check_circle' },
  emprunte: { libelle: 'Emprunté', ton: 'info', icone: 'schedule' },
  reserve: { libelle: 'Réservé', ton: 'warning', icone: 'bookmark' },
  perdu: { libelle: 'Perdu', ton: 'neutral', icone: 'help' },
};

export const ETAT_EXEMPLAIRE: Record<EtatExemplaire, InfoStatut> = {
  neuf: { libelle: 'Neuf', ton: 'success', icone: 'auto_awesome' },
  bon: { libelle: 'Bon état', ton: 'info', icone: 'thumb_up' },
  use: { libelle: 'Usé', ton: 'warning', icone: 'history' },
  abime: { libelle: 'Abîmé', ton: 'danger', icone: 'heart_broken' },
};

export const STATUT_RESERVATION: Record<StatutReservation, InfoStatut> = {
  en_attente: { libelle: 'En attente', ton: 'warning', icone: 'hourglass_top' },
  prete: { libelle: 'Prête à retirer', ton: 'success', icone: 'inventory' },
  annulee: { libelle: 'Annulée', ton: 'neutral', icone: 'cancel' },
  honoree: { libelle: 'Honorée', ton: 'info', icone: 'task_alt' },
};

export const STATUT_COMMANDE: Record<StatutCommande, InfoStatut> = {
  en_attente: { libelle: 'En attente', ton: 'warning', icone: 'hourglass_top' },
  payee: { libelle: 'Payée', ton: 'primary', icone: 'paid' },
  expediee: { libelle: 'Expédiée', ton: 'info', icone: 'local_shipping' },
  livree: { libelle: 'Livrée', ton: 'success', icone: 'task_alt' },
  annulee: { libelle: 'Annulée', ton: 'neutral', icone: 'cancel' },
};

export const STATUT_PANIER: Record<StatutPanier, InfoStatut> = {
  actif: { libelle: 'En cours', ton: 'primary', icone: 'shopping_bag' },
  valide: { libelle: 'Validé', ton: 'success', icone: 'task_alt' },
  abandonne: { libelle: 'Abandonné', ton: 'neutral', icone: 'remove_shopping_cart' },
};

/**
 * Transitions autorisées (miroir des règles du backend) : l'interface ne
 * propose que les changements de statut que l'API acceptera.
 */
export const TRANSITIONS_RESERVATION: Record<StatutReservation, readonly StatutReservation[]> = {
  en_attente: ['prete', 'annulee'],
  prete: ['honoree', 'annulee'],
  annulee: [],
  honoree: [],
};

export const TRANSITIONS_COMMANDE: Record<StatutCommande, readonly StatutCommande[]> = {
  en_attente: ['payee', 'annulee'],
  payee: ['expediee', 'annulee'],
  expediee: ['livree'],
  livree: [],
  annulee: [],
};
