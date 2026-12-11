import { HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { firstValueFrom } from 'rxjs';
import dbJson from '../../assets/mock/db.json';
import { messageErreur } from './api/api-error';
import { STORAGE_KEYS } from './config/app.constants';
import { adherentGuard, adminGuard, authGuard, guestGuard } from './guards/auth.guards';
import { authInterceptor } from './interceptors/auth.interceptor';
import { errorInterceptor } from './interceptors/error.interceptor';
import { mockBackendInterceptor } from './mock/mock-backend.interceptor';
import { MockDatabase } from './mock/mock-database';
import { AuthService } from './services/auth.service';
import { LivreService } from './services/livre.service';
import { NotificationService } from './services/notification.service';
import { StatsService } from './services/stats.service';

/** Flux complet : AuthService → authInterceptor → errorInterceptor → faux backend. */
describe('Authentification', () => {
  let auth: AuthService;
  let notifications: { erreur: ReturnType<typeof vi.fn>; succes: ReturnType<typeof vi.fn> };

  // Précharge le module du faux serveur (importé à la demande par l'intercepteur)
  beforeAll(() => import('./mock/mock-server'));

  beforeEach(() => {
    localStorage.clear();
    notifications = { erreur: vi.fn(), succes: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(
          withInterceptors([authInterceptor, errorInterceptor, mockBackendInterceptor]),
        ),
        provideHttpClientTesting(),
        { provide: NotificationService, useValue: notifications },
      ],
    });
    auth = TestBed.inject(AuthService);
  });

  /** Lance un appel HTTP et sert db.json au premier accès du mock. */
  async function appel<T>(obs: () => Promise<T>): Promise<T> {
    const promesse = obs();
    // Le faux serveur est chargé par import dynamique (déjà en cache, voir beforeAll) :
    // on laisse passer un tour de boucle pour que la requête db.json soit émise.
    await new Promise((r) => setTimeout(r));
    TestBed.inject(HttpTestingController)
      .match('assets/mock/db.json')
      .forEach((r) => r.flush(structuredClone(dbJson)));
    return promesse;
  }

  const runGuard = (guard: typeof authGuard, url = '/espace') =>
    TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
    );
  const urlDe = (res: unknown) => TestBed.inject(Router).serializeUrl(res as UrlTree);

  it('connecte un adhérent, mémorise la session et envoie le token', async () => {
    const u = await appel(() =>
      firstValueFrom(auth.login({ email: 'adherent@exlibris.ma', mot_de_passe: 'password123' })),
    );
    expect(u.prenom).toBe('Salma');
    expect(auth.estAdherent()).toBe(true);
    expect(auth.accueil()).toBe('/espace');
    expect(localStorage.getItem(STORAGE_KEYS.session)).toContain(auth.token() ?? 'x');

    // Requête protégée : passe grâce au header Authorization ajouté par l'intercepteur
    const recos = await firstValueFrom(TestBed.inject(LivreService).mesRecommandations());
    expect(recos.length).toBeGreaterThan(0);
  });

  it('refuse un compte désactivé sans snackbar globale (erreur affichée par le formulaire)', async () => {
    const erreur = await appel(() =>
      firstValueFrom(
        auth.login({ email: 'lucas.moreau@mail.com', mot_de_passe: 'password123' }),
      ).catch((e: unknown) => e),
    );
    expect((erreur as HttpErrorResponse).status).toBe(403);
    expect(messageErreur(erreur)).toContain('désactivé');
    expect(notifications.erreur).not.toHaveBeenCalled();
    expect(auth.estConnecte()).toBe(false);
  });

  it('403 : snackbar avec le detail FastAPI', async () => {
    await appel(() =>
      firstValueFrom(auth.login({ email: 'adherent@exlibris.ma', mot_de_passe: 'password123' })),
    );
    await firstValueFrom(TestBed.inject(StatsService).dashboard()).catch(() => null);
    expect(notifications.erreur).toHaveBeenCalledWith('Accès réservé aux administrateurs');
    expect(auth.estConnecte()).toBe(true);
  });

  it('401 : déconnexion automatique et retour à la connexion', async () => {
    await appel(() =>
      firstValueFrom(auth.login({ email: 'admin@exlibris.ma', mot_de_passe: 'password123' })),
    );
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    // Le compte est désactivé côté serveur pendant la session : le token devient invalide
    const admin = TestBed.inject(MockDatabase)
      .get()
      .utilisateurs.find((u) => u.email === 'admin@exlibris.ma');
    if (admin) admin.actif = false;
    await firstValueFrom(TestBed.inject(StatsService).dashboard()).catch(() => null);
    expect(auth.estConnecte()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/connexion'], expect.anything());
  });

  it('guards : redirections selon la connexion et le rôle', async () => {
    expect(urlDe(runGuard(authGuard, '/espace/emprunts'))).toBe(
      '/connexion?returnUrl=%2Fespace%2Femprunts',
    );
    expect(urlDe(runGuard(adminGuard, '/admin'))).toBe('/connexion?returnUrl=%2Fadmin');
    expect(runGuard(guestGuard)).toBe(true);

    await appel(() =>
      firstValueFrom(auth.login({ email: 'adherent@exlibris.ma', mot_de_passe: 'password123' })),
    );
    expect(runGuard(authGuard)).toBe(true);
    expect(runGuard(adherentGuard)).toBe(true);
    expect(urlDe(runGuard(adminGuard, '/admin'))).toBe('/espace');
    expect(urlDe(runGuard(guestGuard))).toBe('/espace');
  });

  it('messageErreur gère les erreurs de validation FastAPI (422)', () => {
    const err = new HttpErrorResponse({
      status: 422,
      error: { detail: [{ loc: ['body', 'email'], msg: 'value is not a valid email address' }] },
    });
    expect(messageErreur(err)).toBe('email : value is not a valid email address');
    expect(messageErreur(new HttpErrorResponse({ status: 0 }))).toContain('joindre le serveur');
  });
});
