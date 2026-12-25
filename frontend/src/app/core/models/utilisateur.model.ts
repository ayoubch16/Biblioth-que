import { IsoDate, PageParams } from './common.model';

export const ROLES = ['admin', 'adherent'] as const;
export type Role = (typeof ROLES)[number];

/** Utilisateur tel que renvoyé par l'API (jamais de mot de passe). */
export interface Utilisateur {
  id_utilisateur: number;
  nom: string;
  nom_ar?: string | null;
  prenom: string;
  prenom_ar?: string | null;
  email: string;
  role: Role;
  photo_profil: string | null;
  telephone: string | null;
  date_inscription: IsoDate;
  actif: boolean;
  /**
   * Vrai backend : compte créé par un administrateur avec un mot de passe temporaire,
   * qui doit être changé avant toute autre action. Absent du mock (= false).
   */
  doit_changer_mot_de_passe?: boolean;
}

/**
 * Réponse de POST /utilisateurs. Avec le vrai backend, le mot de passe est
 * généré par le serveur et renvoyé une seule fois ici.
 */
export interface UtilisateurCree extends Utilisateur {
  mot_de_passe_temporaire?: string;
}

/** POST /utilisateurs (admin). */
export interface UtilisateurCreate {
  nom: string;
  nom_ar?: string | null;
  prenom: string;
  prenom_ar?: string | null;
  email: string;
  /** Ignoré par le vrai backend, qui génère un mot de passe temporaire. */
  mot_de_passe: string;
  role: Role;
  telephone?: string | null;
  photo_profil?: string | null;
}

/** PUT /utilisateurs/{id} (admin). Le mot de passe n'est pas modifiable ici. */
export type UtilisateurUpdate = Omit<UtilisateurCreate, 'mot_de_passe'>;

/** PUT /utilisateurs/moi : profil de l'utilisateur connecté. */
export interface ProfilUpdate {
  nom: string;
  nom_ar?: string | null;
  prenom: string;
  prenom_ar?: string | null;
  telephone: string | null;
  photo_profil: string | null;
  /** Renseigné uniquement pour changer de mot de passe. */
  mot_de_passe?: string;
  /** Mot de passe actuel, exigé par le vrai backend pour en changer. */
  mot_de_passe_actuel?: string;
}

/** Filtres de GET /utilisateurs. */
export interface UtilisateurFiltres extends PageParams {
  q?: string;
  role?: Role;
  actif?: boolean;
}
