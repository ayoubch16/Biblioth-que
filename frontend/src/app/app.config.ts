import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import localeFr from '@angular/common/locales/fr';
import {
  ApplicationConfig,
  DEFAULT_CURRENCY_CODE,
  LOCALE_ID,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { MatIconRegistry } from '@angular/material/icon';
import {
  TitleStrategy,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withViewTransitions,
} from '@angular/router';
import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { DEMO_RESET } from './core/config/demo';
import { backendAdapterInterceptor } from './core/backend/backend-adapter.interceptor';
import { mockBackendInterceptor, reinitialisationDemo } from './core/mock/mock-backend.interceptor';
import { AuthService } from './core/services/auth.service';
import { DEVISE } from './core/config/app.constants';
import { Directionality } from '@angular/cdk/bidi';
import { DirectionLangue } from './core/i18n/direction-langue';
import { PageTitleStrategy } from './core/services/page-title.strategy';

registerLocaleData(localeFr);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(), // paramètres de route → input() des composants
      withViewTransitions({ skipInitialTransition: true }), // transitions de pages
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
    ),
    { provide: TitleStrategy, useClass: PageTitleStrategy },
    // Sens de lecture des composants Material : suit la langue (RTL pour l’arabe).
    { provide: Directionality, useClass: DirectionLangue },
    // Ordre : token, puis gestion des erreurs, puis en dernier ce qui joue le rôle du serveur :
    // le faux backend (mock) ou l'adaptateur vers le vrai backend FastAPI.
    provideHttpClient(
      withFetch(),
      withInterceptors([
        authInterceptor,
        errorInterceptor,
        environment.useMock ? mockBackendInterceptor : backendAdapterInterceptor,
      ]),
    ),
    // Mode mock : action de réinitialisation des données de démo (bouton dans l'admin)
    ...(environment.useMock ? [{ provide: DEMO_RESET, useFactory: reinitialisationDemo }] : []),
    { provide: LOCALE_ID, useValue: 'fr-FR' },
    { provide: DEFAULT_CURRENCY_CODE, useValue: DEVISE },
    // <mat-icon> utilise la police Material Symbols (chargée dans index.html).
    provideAppInitializer(() => {
      inject(MatIconRegistry).setDefaultFontSetClass('material-symbols-outlined');
    }),
    // Session restaurée depuis le localStorage : vérification en arrière-plan.
    provideAppInitializer(() => inject(AuthService).verifierSession()),
  ],
};
