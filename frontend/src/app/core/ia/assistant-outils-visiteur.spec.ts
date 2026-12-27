import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AssistantOutils } from './assistant-outils';
import { AssistantOutilsVisiteur } from './assistant-outils-visiteur';

/** Tests sans réseau : les réponses du backend sont simulées. */
describe('AssistantOutilsVisiteur', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('ne propose que les outils du catalogue public', () => {
    const noms = TestBed.inject(AssistantOutilsVisiteur).outils.map((o) => o.nom);
    expect(noms).toEqual([
      'chercher_livres',
      'details_livre',
      'lister_categories',
      'chercher_auteur_ou_editeur',
      'livres_en_vente',
    ]);
  });

  it('l’assistant adhérent garde les outils du catalogue et ceux du compte', () => {
    const noms = TestBed.inject(AssistantOutils).outils.map((o) => o.nom);
    expect(noms).toEqual(
      expect.arrayContaining(['chercher_livres', 'details_livre', 'lister_categories']),
    );
    expect(noms).toEqual(
      expect.arrayContaining(['mes_emprunts', 'mes_reservations', 'mes_amendes']),
    );
  });

  it('lister_categories déduit les genres des livres publics, sans appeler /categories', async () => {
    const outil = TestBed.inject(AssistantOutilsVisiteur).outils.find(
      (o) => o.nom === 'lister_categories',
    )!;

    const resultat = outil.executer({});
    const requete = await vi.waitFor(() => http.expectOne((r) => r.url === '/api/livres'));
    requete.flush({
      items: [
        { id_livre: 1, categorie: { id_categorie: 10, nom: 'Roman' } },
        { id_livre: 2, categorie: { id_categorie: 11, nom: 'Science' } },
        { id_livre: 3, categorie: { id_categorie: 10, nom: 'Roman' } },
      ],
      total: 3,
      page: 1,
      size: 100,
    });

    expect(await resultat).toEqual(['Roman', 'Science']);
    http.expectNone((r) => r.url.includes('categories'));
  });
});
