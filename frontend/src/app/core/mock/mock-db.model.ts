/**
 * Structure de src/assets/mock/db.json : une « table » par entité du MCD,
 * avec les lignes brutes (clés étrangères sous forme d'ids, comme en base MySQL).
 * Les réponses enrichies (Livre avec auteurs en objets, etc.) sont construites
 * à partir de ces lignes par le faux backend.
 *
 * Ce fichier appartient au mock : il disparaîtra avec le dossier core/mock/.
 */
import {
  Auteur,
  Categorie,
  Editeur,
  EtatExemplaire,
  IsoDate,
  IsoDateTime,
  Role,
  StatutCommande,
  StatutExemplaire,
  StatutPanier,
  StatutReservation,
  TypeAction,
} from '../models';

export interface UtilisateurRow {
  id_utilisateur: number;
  nom: string;
  nom_ar?: string | null;
  prenom: string;
  prenom_ar?: string | null;
  email: string;
  /** En clair UNIQUEMENT dans le mock. */
  mot_de_passe: string;
  role: Role;
  photo_profil: string | null;
  telephone: string | null;
  date_inscription: IsoDate;
  actif: boolean;
}

export interface LivreRow {
  id_livre: number;
  isbn: string;
  titre: string;
  titre_ar?: string | null;
  description: string | null;
  description_ar?: string | null;
  quantite_totale: number;
  annee_publication: number | null;
  prix_vente: number | null;
  stock_vente: number;
  id_editeur: number | null;
  id_categorie: number | null;
  /** Ids des auteurs (association ÉCRIRE). */
  auteurs: number[];
}

export interface ExemplaireRow {
  code_barre: string;
  etat: EtatExemplaire;
  statut: StatutExemplaire;
  id_livre: number;
}

export interface EmpruntRow {
  id_emprunt: number;
  date_emprunt: IsoDate;
  date_retour_prevue: IsoDate;
  date_retour_effective: IsoDate | null;
  id_utilisateur: number;
  code_barre: string;
}

export interface AmendeRow {
  id_amende: number;
  montant: number;
  payee: boolean;
  id_emprunt: number;
}

export interface ReservationRow {
  id_utilisateur: number;
  id_livre: number;
  date_reservation: IsoDate;
  statut: StatutReservation;
}

export interface PanierRow {
  id_panier: number;
  statut: StatutPanier;
  date_creation: IsoDate;
  id_utilisateur: number;
}

export interface LignePanierRow {
  id_panier: number;
  id_livre: number;
  type_action: TypeAction;
  quantite: number;
}

export interface CommandeRow {
  id_commande: number;
  date_commande: IsoDateTime;
  statut: StatutCommande;
  montant_total: number;
  id_utilisateur: number;
}

export interface LigneCommandeRow {
  id_commande: number;
  id_livre: number;
  quantite: number;
  prix_unitaire: number;
}

export interface MockDb {
  _meta: {
    /** Date du jour utilisée lors de la génération (sert à recaler les dates). */
    date_reference: IsoDate;
    /**
     * Vrai backend uniquement : les exemplaires ne sont pas lisibles (visiteur non connecté).
     * quantite_totale vient alors du livre, et la disponibilité des livres vient de
     * disponibilites_publiques (null si le backend ne la donne pas).
     */
    exemplaires_inconnus?: boolean;
    disponibilites_publiques?: Record<number, number | null>;
  };
  utilisateurs: UtilisateurRow[];
  categories: Categorie[];
  editeurs: Editeur[];
  auteurs: Auteur[];
  livres: LivreRow[];
  exemplaires: ExemplaireRow[];
  emprunts: EmpruntRow[];
  amendes: AmendeRow[];
  reservations: ReservationRow[];
  paniers: PanierRow[];
  lignes_panier: LignePanierRow[];
  commandes: CommandeRow[];
  lignes_commande: LigneCommandeRow[];
}
