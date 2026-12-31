import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { lignePanier, panier } from '../../testing/fabriques';
import { PanierService } from './panier.service';

describe('PanierService', () => {
  let service: PanierService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PanierService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('démarre sans panier : 0 article, total 0', () => {
    expect(service.panier()).toBeNull();
    expect(service.nbArticles()).toBe(0);
    expect(service.total()).toBe(0);
  });

  it('charger : GET /panier et met à jour le compteur et le total', () => {
    const p = panier([
      lignePanier({ id_livre: 1, quantite: 2, sous_total: 100 }),
      lignePanier({ id_livre: 2, type_action: 'reservation', quantite: 1, sous_total: 0 }),
    ]);
    service.charger().subscribe();
    http.expectOne({ method: 'GET', url: '/api/panier' }).flush(p);

    expect(service.panier()).toEqual(p);
    expect(service.nbArticles()).toBe(3); // somme des quantités, réservation comprise
    expect(service.total()).toBe(100);
  });

  it('ajouter : POST /panier/lignes avec la ligne', () => {
    const ligne = { id_livre: 5, type_action: 'achat' as const, quantite: 1 };
    service.ajouter(ligne).subscribe();
    const req = http.expectOne({ method: 'POST', url: '/api/panier/lignes' });
    expect(req.request.body).toEqual(ligne);
    req.flush(panier([lignePanier({ id_livre: 5 })]));
    expect(service.nbArticles()).toBe(1);
  });

  it('modifier : PATCH /panier/lignes/:id_livre', () => {
    service.modifier(5, { quantite: 3 }).subscribe();
    const req = http.expectOne({ method: 'PATCH', url: '/api/panier/lignes/5' });
    expect(req.request.body).toEqual({ quantite: 3 });
    req.flush(panier([lignePanier({ id_livre: 5, quantite: 3, sous_total: 150 })]));
    expect(service.nbArticles()).toBe(3);
    expect(service.total()).toBe(150);
  });

  it('retirer : DELETE /panier/lignes/:id_livre', () => {
    service.retirer(5).subscribe();
    http.expectOne({ method: 'DELETE', url: '/api/panier/lignes/5' }).flush(panier([]));
    expect(service.nbArticles()).toBe(0);
  });

  it('valider : POST /panier/valider puis le panier est vidé', () => {
    service.charger().subscribe();
    http.expectOne('/api/panier').flush(panier([lignePanier()]));

    service.valider().subscribe();
    http.expectOne({ method: 'POST', url: '/api/panier/valider' }).flush({});
    expect(service.panier()).toBeNull();
    expect(service.nbArticles()).toBe(0);
  });

  it('une erreur HTTP ne modifie pas l’état connu du panier', () => {
    service.charger().subscribe();
    http.expectOne('/api/panier').flush(panier([lignePanier()]));

    const erreur = vi.fn();
    service
      .ajouter({ id_livre: 9, type_action: 'achat', quantite: 99 })
      .subscribe({ error: erreur });
    http
      .expectOne('/api/panier/lignes')
      .flush({ detail: 'Stock insuffisant' }, { status: 409, statusText: 'Conflict' });
    expect(erreur).toHaveBeenCalled();
    expect(service.nbArticles()).toBe(1);
  });

  it('vider (déconnexion) oublie le panier sans requête', () => {
    service.charger().subscribe();
    http.expectOne('/api/panier').flush(panier([lignePanier()]));
    service.vider();
    expect(service.panier()).toBeNull();
  });
});
