import { Utilisateur } from './utilisateur.model';

/** POST /auth/login */
export interface LoginRequest {
  email: string;
  mot_de_passe: string;
}

/** POST /auth/register : crée toujours un compte adhérent. */
export interface RegisterRequest {
  nom: string;
  prenom: string;
  email: string;
  mot_de_passe: string;
  telephone?: string | null;
}

/** Réponse de /auth/login et /auth/register. */
export interface TokenResponse {
  access_token: string;
  token_type: 'bearer';
  utilisateur: Utilisateur;
}
