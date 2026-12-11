import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Role } from '../models';
import { AuthService } from '../services/auth.service';

/** Utilisateur connecté requis ; sinon redirection vers la connexion avec retour prévu. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  return (
    auth.estConnecte() ||
    inject(Router).createUrlTree(['/connexion'], { queryParams: { returnUrl: state.url } })
  );
};

/** Connexion + rôle donné requis ; un utilisateur d'un autre rôle est renvoyé vers son espace. */
function roleGuard(role: Role): CanActivateFn {
  return (route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    if (!auth.estConnecte()) {
      return router.createUrlTree(['/connexion'], { queryParams: { returnUrl: state.url } });
    }
    return auth.role() === role || router.parseUrl(auth.accueil());
  };
}

export const adminGuard: CanActivateFn = roleGuard('admin');
export const adherentGuard: CanActivateFn = roleGuard('adherent');

/** Pages connexion / inscription : un utilisateur déjà connecté va directement dans son espace. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return !auth.estConnecte() || inject(Router).parseUrl(auth.accueil());
};
