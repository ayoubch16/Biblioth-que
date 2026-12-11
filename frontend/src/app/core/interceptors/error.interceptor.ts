import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { messageErreur } from '../api/api-error';
import { GESTION_ERREUR_GLOBALE } from '../api/http-context';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

/**
 * Gestion globale des erreurs HTTP :
 * - 401 → déconnexion et retour à la page de connexion (avec retour prévu sur la page courante) ;
 * - autres erreurs → snackbar avec le `detail` renvoyé par FastAPI.
 * L'erreur est toujours propagée : la page peut aussi afficher un état d'erreur.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const notifications = inject(NotificationService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && req.context.get(GESTION_ERREUR_GLOBALE)) {
        if (err.status === 401) {
          if (auth.estConnecte()) {
            auth.logout({ returnUrl: router.url });
            notifications.erreur('Votre session a expiré. Merci de vous reconnecter.');
          }
        } else {
          notifications.erreur(messageErreur(err));
        }
      }
      return throwError(() => err);
    }),
  );
};
