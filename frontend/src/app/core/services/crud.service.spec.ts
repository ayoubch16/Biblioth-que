import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { Auteur, Livre } from '../models';
import { page } from '../../testing/fabriques';
import { LivreService } from './livre.service';
import { AuteurService, CategorieService } from './referentiels.service';

describe('CrudService', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  describe('LivreService (CRUD simple)', () => {
    let service: LivreService;
    beforeEach(() => (service = TestBed.inject(LivreService)));

    it('list : GET /livres avec seulement les filtres renseignés', () => {
      service.list({ q: 'camus', page: 2, categorie: undefined }).subscribe();
      const req = http.expectOne((r) => r.url === '/api/livres');
      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('q')).toBe('camus');
      expect(req.request.params.get('page')).toBe('2');
      expect(req.request.params.has('categorie')).toBe(false);
      req.flush(page([]));
    });

    it('get, create, update, delete : bonnes méthodes et URLs', () => {
      const livre = { id_livre: 4, titre: 'Dune' } as Livre;
      const corps = { titre: 'Dune' } as never;

      service.get(4).subscribe();
      http.expectOne({ method: 'GET', url: '/api/livres/4' }).flush(livre);

      service.create(corps).subscribe();
      const post = http.expectOne({ method: 'POST', url: '/api/livres' });
      expect(post.request.body).toEqual(corps);
      post.flush(livre);

      service.update(4, corps).subscribe();
      http.expectOne({ method: 'PUT', url: '/api/livres/4' }).flush(livre);

      service.delete(4).subscribe();
      http.expectOne({ method: 'DELETE', url: '/api/livres/4' }).flush(null);
    });

    it('recommandations d’un livre et recommandations personnelles', () => {
      service.recommandations(4).subscribe();
      http.expectOne('/api/livres/4/recommandations').flush([]);
      service.mesRecommandations().subscribe();
      http.expectOne('/api/recommandations/moi').flush([]);
    });
  });

  describe('CachedCrudService (référentiels)', () => {
    let auteurs: AuteurService;
    const camus = { id_auteur: 1, prenom: 'Albert', nom: 'Camus' } as Auteur;
    const hugo = { id_auteur: 2, prenom: 'Victor', nom: 'Hugo' } as Auteur;

    beforeEach(() => (auteurs = TestBed.inject(AuteurService)));

    it('all$ charge la liste complète une seule fois pour tous les abonnés', async () => {
      const a = firstValueFrom(auteurs.all$);
      const b = firstValueFrom(auteurs.all$);
      const req = http.expectOne((r) => r.url === '/api/auteurs');
      expect(req.request.params.get('size')).toBe('1000');
      req.flush(page([camus]));

      expect(await a).toEqual([camus]);
      expect(await b).toEqual([camus]);
      // Un nouvel abonné reçoit la valeur en cache, sans nouvelle requête.
      expect(await firstValueFrom(auteurs.all$)).toEqual([camus]);
      http.expectNone('/api/auteurs');
    });

    it('recharge le cache après une création', async () => {
      const valeurs: Auteur[][] = [];
      auteurs.all$.subscribe((v) => valeurs.push(v));
      http.expectOne((r) => r.url === '/api/auteurs' && r.method === 'GET').flush(page([camus]));

      auteurs.create({ prenom: 'Victor', nom: 'Hugo' } as never).subscribe();
      http.expectOne({ method: 'POST', url: '/api/auteurs' }).flush(hugo);
      http
        .expectOne((r) => r.url === '/api/auteurs' && r.method === 'GET')
        .flush(page([camus, hugo]));

      expect(valeurs).toEqual([[camus], [camus, hugo]]);
    });

    it('recharge aussi après une modification et une suppression', () => {
      auteurs.all$.subscribe();
      http.expectOne((r) => r.method === 'GET').flush(page([camus]));

      auteurs.update(1, { prenom: 'A.', nom: 'Camus' } as never).subscribe();
      http.expectOne({ method: 'PUT', url: '/api/auteurs/1' }).flush(camus);
      http.expectOne((r) => r.method === 'GET').flush(page([camus]));

      auteurs.delete(1).subscribe();
      http.expectOne({ method: 'DELETE', url: '/api/auteurs/1' }).flush(null);
      http.expectOne((r) => r.method === 'GET').flush(page([]));
    });

    it('chaque référentiel a son propre cache et son propre chemin', () => {
      TestBed.inject(CategorieService).all$.subscribe();
      http.expectOne((r) => r.url === '/api/categories').flush(page([]));
      http.expectNone((r) => r.url === '/api/auteurs');
    });
  });
});
