import { traduire } from '../../core/i18n/langue.service';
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
  disponible: { get libelle() { return traduire('Disponible'); }, ton: 'success', icone: 'check_circle' },
  emprunte: { get libelle() { return traduire('Emprunté'); }, ton: 'info', icone: 'schedule' },
  reserve: { get libelle() { return traduire('Réservé'); }, ton: 'warning', icone: 'bookmark' },
  perdu: { get libelle() { return traduire('Perdu'); }, ton: 'neutral', icone: 'help' },
};

export const ETAT_EXEMPLAIRE: Record<EtatExemplaire, InfoStatut> = {
  neuf: { get libelle() { return traduire('Neuf'); }, ton: 'success', icone: 'auto_awesome' },
  bon: { get libelle() { return traduire('Bon état'); }, ton: 'info', icone: 'thumb_up' },
  use: { get libelle() { return traduire('Usé'); }, ton: 'warning', icone: 'history' },
  abime: { get libelle() { return traduire('Abîmé'); }, ton: 'danger', icone: 'heart_broken' },
};

export const STATUT_RESERVATION: Record<StatutReservation, InfoStatut> = {
  en_attente: { get libelle() { return traduire('En attente'); }, ton: 'warning', icone: 'hourglass_top' },
  prete: { get libelle() { return traduire('Prête à retirer'); }, ton: 'success', icone: 'inventory' },
  annulee: { get libelle() { return traduire('Annulée'); }, ton: 'neutral', icone: 'cancel' },
  honoree: { get libelle() { return traduire('Honorée'); }, ton: 'info', icone: 'task_alt' },
};

export const STATUT_COMMANDE: Record<StatutCommande, InfoStatut> = {
  en_attente: { get libelle() { return traduire('En attente'); }, ton: 'warning', icone: 'hourglass_top' },
  payee: { get libelle() { return traduire('Payée'); }, ton: 'primary', icone: 'paid' },
  expediee: { get libelle() { return traduire('Expédiée'); }, ton: 'info', icone: 'local_shipping' },
  livree: { get libelle() { return traduire('Livrée'); }, ton: 'success', icone: 'task_alt' },
  annulee: { get libelle() { return traduire('Annulée'); }, ton: 'neutral', icone: 'cancel' },
};

export const STATUT_PANIER: Record<StatutPanier, InfoStatut> = {
  actif: { get libelle() { return traduire('En cours'); }, ton: 'primary', icone: 'shopping_bag' },
  valide: { get libelle() { return traduire('Validé'); }, ton: 'success', icone: 'task_alt' },
  abandonne: { get libelle() { return traduire('Abandonné'); }, ton: 'neutral', icone: 'remove_shopping_cart' },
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
