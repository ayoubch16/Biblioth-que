import { EnvironmentInjector, Injectable, inject } from '@angular/core';
import type { MatSnackBar, MatSnackBarConfig } from '@angular/material/snack-bar';
import { traduire } from '../i18n/langue.service';

/** Durée d'affichage par défaut (ms). */
const DUREE = 4000;
/** Un message d'erreur demande plus de temps de lecture. */
const DUREE_ERREUR = 6000;

/**
 * Messages éphémères (snackbar) de succès, d'erreur ou d'information.
 *
 * MatSnackBar (et l'overlay CDK qu'il embarque, ~100 kB) est chargé à la
 * demande au premier message : il ne pèse pas sur le bundle initial alors que
 * ce service est utilisé dès le démarrage (intercepteur d'erreurs).
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly injector = inject(EnvironmentInjector);
  private snackBar: Promise<MatSnackBar> | null = null;

  succes(message: string): void {
    this.ouvrir(message, 'OK', { panelClass: 'bib-snack-success' });
  }

  erreur(message: string): void {
    this.ouvrir(message, 'Fermer', { panelClass: 'bib-snack-error', duration: DUREE_ERREUR });
  }

  info(message: string): void {
    this.ouvrir(message, 'OK');
  }

  /** Message à lire attentivement (ex. mot de passe temporaire) : reste affiché jusqu'au clic. */
  important(message: string): void {
    this.ouvrir(message, 'J’ai noté', { duration: 0 });
  }

  private ouvrir(message: string, action: string, config: MatSnackBarConfig = {}): void {
    this.snackBar ??= import('@angular/material/snack-bar').then((m) =>
      this.injector.get(m.MatSnackBar),
    );
    void this.snackBar.then((snackBar) =>
      snackBar.open(traduire(message), traduire(action), {
        duration: DUREE,
        horizontalPosition: 'center',
        verticalPosition: 'bottom',
        ...config,
      }),
    );
  }
}
