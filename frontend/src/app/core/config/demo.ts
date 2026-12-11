import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';

/**
 * Action « Réinitialiser les données de démo ». Fournie uniquement en mode mock
 * (app.config.ts) : l'admin l'injecte en { optional: true } et masque le bouton
 * si elle est absente. Ainsi aucun composant ne dépend du dossier core/mock/.
 */
export const DEMO_RESET = new InjectionToken<() => Observable<unknown>>('DEMO_RESET');
