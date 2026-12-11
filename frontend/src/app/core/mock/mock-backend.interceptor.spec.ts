import { HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import dbJson from '../../../assets/mock/db.json';
import { Livre, Page } from '../models';
import { CategorieService } from '../services/referentiels.service';
import { LivreService } from '../services/livre.service';
import { mockBackendInterceptor } from './mock-backend.interceptor';

/** Intégration : les services Angular parlent au faux backend via HttpClient. */
describe('mockBackendInterceptor', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([mockBackendInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  /**
   * Répond au chargement initial de db.json (seule requête qui sort réellement).
   * Le faux serveur étant chargé à la demande (import dynamique), la requête
   * part de façon asynchrone : on l'attend.
   */
  const servirDb = async () =>
    (await vi.waitFor(() => http.expectOne('assets/mock/db.json'))).flush(structuredClone(dbJson));

  it('répond comme une API REST, avec latence simulée', async () => {
    const debut = performance.now();
    const promesse = firstValueFrom(TestBed.inject(LivreService).list({ q: 'camus', size: 2 }));
    await servirDb();
    const page: Page<Livre> = await promesse;

    expect(performance.now() - debut).toBeGreaterThanOrEqual(190);
    expect(page).toMatchObject({ page: 1, size: 2 });
    expect(page.total).toBe(4);
    http.verify(); // aucune requête réelle vers l'API
  });

  it('transforme les erreurs métier en HttpErrorResponse { detail }', async () => {
    const promesse = firstValueFrom(TestBed.inject(LivreService).get(999));
    await servirDb();
    const erreur = await promesse.then(
      () => null,
      (e: unknown) => e,
    );
    expect(erreur).toBeInstanceOf(HttpErrorResponse);
    expect((erreur as HttpErrorResponse).status).toBe(404);
    expect((erreur as HttpErrorResponse).error).toEqual({ detail: 'Livre introuvable' });
  });

  it('met en cache les référentiels (une seule requête partagée)', async () => {
    const service = TestBed.inject(CategorieService);
    const premier = firstValueFrom(service.all$);
    await servirDb();
    const [a, b] = await Promise.all([premier, firstValueFrom(service.all$)]);
    expect(a).toHaveLength(6);
    expect(b).toBe(a); // même tableau : pas de seconde requête
  });
});
