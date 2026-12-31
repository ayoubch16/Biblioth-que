import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { amende, emprunt, page, reservation } from '../../testing/fabriques';
import { AmendeService } from './amende.service';
import { EmpruntService } from './emprunt.service';
import { ReservationService } from './reservation.service';

/** Services HTTP des prêts, réservations et amendes : méthode, URL, paramètres et corps. */
describe('services métier', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  describe('EmpruntService', () => {
    let service: EmpruntService;
    beforeEach(() => (service = TestBed.inject(EmpruntService)));

    it('list (admin) : GET /emprunts avec les filtres', () => {
      let resultat;
      service.list({ en_retard: true, page: 1 }).subscribe((p) => (resultat = p));
      const req = http.expectOne((r) => r.url === '/api/emprunts');
      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('en_retard')).toBe('true');
      req.flush(page([emprunt()]));
      expect(resultat).toEqual(page([emprunt()]));
    });

    it('mesEmprunts : GET /emprunts/moi', () => {
      service.mesEmprunts({ en_cours: true }).subscribe();
      const req = http.expectOne((r) => r.url === '/api/emprunts/moi');
      expect(req.request.params.get('en_cours')).toBe('true');
      req.flush(page([]));
    });

    it('create : POST /emprunts avec l’adhérent et le code-barres', () => {
      const corps = { id_utilisateur: 7, code_barre: 'BIB-001-01' };
      service.create(corps).subscribe();
      const req = http.expectOne({ method: 'POST', url: '/api/emprunts' });
      expect(req.request.body).toEqual(corps);
      req.flush(emprunt());
    });

    it('retour : POST /emprunts/:id/retour', () => {
      service.retour(10).subscribe();
      http
        .expectOne({ method: 'POST', url: '/api/emprunts/10/retour' })
        .flush({ emprunt: emprunt(), amende: null });
    });
  });

  describe('ReservationService', () => {
    let service: ReservationService;
    beforeEach(() => (service = TestBed.inject(ReservationService)));

    it('reserver : POST /reservations avec l’id du livre seulement', () => {
      service.reserver(12).subscribe();
      const req = http.expectOne({ method: 'POST', url: '/api/reservations' });
      expect(req.request.body).toEqual({ id_livre: 12 });
      req.flush(reservation({ id_livre: 12 }));
    });

    it('changerStatut : PATCH /reservations/:id_utilisateur/:id_livre', () => {
      service.changerStatut({ id_utilisateur: 7, id_livre: 12 }, 'prete').subscribe();
      const req = http.expectOne({ method: 'PATCH', url: '/api/reservations/7/12' });
      expect(req.request.body).toEqual({ statut: 'prete' });
      req.flush(reservation({ statut: 'prete' }));
    });

    it('annuler : raccourci vers le statut « annulee »', () => {
      service.annuler({ id_utilisateur: 7, id_livre: 12 }).subscribe();
      const req = http.expectOne('/api/reservations/7/12');
      expect(req.request.body).toEqual({ statut: 'annulee' });
      req.flush(reservation({ statut: 'annulee' }));
    });

    it('list et mesReservations', () => {
      service.list({ statut: 'en_attente' }).subscribe();
      const req = http.expectOne((r) => r.url === '/api/reservations');
      expect(req.request.params.get('statut')).toBe('en_attente');
      req.flush(page([]));

      service.mesReservations().subscribe();
      http.expectOne((r) => r.url === '/api/reservations/moi').flush(page([]));
    });
  });

  describe('AmendeService', () => {
    let service: AmendeService;
    beforeEach(() => (service = TestBed.inject(AmendeService)));

    it('payer : PATCH /amendes/:id/payer', () => {
      service.payer(3).subscribe();
      http
        .expectOne({ method: 'PATCH', url: '/api/amendes/3/payer' })
        .flush(amende({ payee: true }));
    });

    it('list (admin) et mesAmendes', () => {
      service.list({ payee: false }).subscribe();
      const req = http.expectOne((r) => r.url === '/api/amendes');
      expect(req.request.params.get('payee')).toBe('false');
      req.flush(page([]));

      service.mesAmendes({ page: 2 }).subscribe();
      const moi = http.expectOne((r) => r.url === '/api/amendes/moi');
      expect(moi.request.params.get('page')).toBe('2');
      moi.flush(page([amende()]));
    });
  });
});
