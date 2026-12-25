/**
 * Réponses du vrai backend FastAPI (schémas Pydantic de backend/src/schemas).
 * Les montants (Decimal) arrivent sous forme de chaînes, ex. "120.00".
 * Ces types ne servent qu'à l'adaptateur : le reste de l'application ne voit
 * que les modèles du contrat (core/models).
 */

export type RoleBackend = 'super_admin' | 'admin' | 'adherent';

export interface TokensBackend {
  access_token: string;
  refresh_token: string;
}

export interface PageBackend<T> {
  items: T[];
  total: number;
  page: number;
  taille: number;
  pages: number;
}

export interface UtilisateurBackend {
  id_utilisateur: number;
  nom_fr: string;
  nom_ar: string | null;
  prenom_fr: string;
  prenom_ar: string | null;
  email: string;
  role: RoleBackend;
  pic_profile: string | null;
  telephone: string | null;
  date_inscription: string;
  actif: boolean;
  doit_changer_mot_de_passe: boolean;
}

export interface CompteTemporaireBackend {
  utilisateur: UtilisateurBackend;
  mot_de_passe_temporaire: string;
}

export interface CategorieBackend {
  id_categorie: number;
  nom_fr: string;
  nom_ar: string | null;
}

export interface EditeurBackend {
  id_editeur: number;
  nom_fr: string;
  nom_ar: string | null;
  pays: string | null;
}

export interface AuteurBackend {
  id_auteur: number;
  nom_fr: string;
  nom_ar: string | null;
  prenom_fr: string | null;
  prenom_ar: string | null;
  nationalite: string | null;
}

/** Le livre ne donne pas les ids de ses relations, seulement leurs champs. */
export interface LivreBackend {
  id_livre: number;
  isbn: string;
  titre_fr: string;
  titre_ar: string | null;
  description_fr: string | null;
  description_ar: string | null;
  quantite_totale: number;
  annee_publication: number | null;
  prix_vente: string | number | null;
  stock_vente: number;
  editeur: Omit<EditeurBackend, 'id_editeur'> | null;
  categorie: Omit<CategorieBackend, 'id_categorie'> | null;
  auteurs: Omit<AuteurBackend, 'id_auteur'>[];
  /** Exemplaires disponibles : fourni par le catalogue public (visiteurs), absent sinon. */
  nb_exemplaires_disponibles?: number | null;
}

export interface ExemplaireBackend {
  id_exemplaire: number;
  code_barre: string;
  etat: 'neuf' | 'bon' | 'use' | 'abime';
  statut: 'disponible' | 'emprunte' | 'reserve' | 'perdu';
  id_livre: number;
}

export interface AmendeBackend {
  id_amende: number;
  id_emprunt: number;
  montant: string | number;
  payee: boolean;
}

export interface EmpruntBackend {
  id_emprunt: number;
  id_utilisateur: number;
  id_exemplaire: number;
  date_emprunt: string;
  date_retour_prevue: string;
  date_retour_effective: string | null;
  amendes: AmendeBackend[];
}

export interface ReservationBackend {
  id_reservation: number;
  id_utilisateur: number;
  id_livre: number;
  date_reservation: string;
  statut: 'en_attente' | 'prete' | 'annulee' | 'honoree';
}

export interface LignePanierBackend {
  id_ligne_panier: number;
  id_livre: number;
  type_action: 'achat' | 'reservation';
  quantite: number;
}

export interface PanierBackend {
  id_panier: number;
  id_utilisateur: number;
  statut: 'actif' | 'valide' | 'abandonne';
  date_creation: string;
  lignes: LignePanierBackend[];
}

export interface LigneCommandeBackend {
  id_ligne_commande: number;
  id_livre: number;
  quantite: number;
  prix_unitaire: string | number;
}

export interface CommandeBackend {
  id_commande: number;
  id_utilisateur: number;
  date_commande: string;
  statut: 'en_attente' | 'payee' | 'expediee' | 'livree' | 'annulee';
  montant_total: string | number;
  lignes: LigneCommandeBackend[];
}

export interface PanierValideBackend {
  panier: PanierBackend;
  commande: CommandeBackend | null;
  reservations: ReservationBackend[];
}
