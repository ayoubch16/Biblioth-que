import { HttpContext, HttpContextToken } from '@angular/common/http';

/**
 * true (par défaut) : l'errorInterceptor affiche les erreurs dans une snackbar
 * et gère la déconnexion sur 401. À désactiver pour les requêtes dont l'erreur
 * est affichée directement dans la page (ex. formulaire de connexion).
 */
export const GESTION_ERREUR_GLOBALE = new HttpContextToken<boolean>(() => true);

/** Contexte HTTP désactivant la gestion globale des erreurs. */
export const sansGestionErreur = () => new HttpContext().set(GESTION_ERREUR_GLOBALE, false);
