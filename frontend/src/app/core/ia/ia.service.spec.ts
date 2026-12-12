import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { valider } from './description-livre.service';
import { GeminiRequete } from './gemini.types';
import { IaErreur, OutilIa } from './ia.model';
import { IaService, messageErreurIa } from './ia.service';

const URL_GEMINI = '/ia/v1beta/models/gemini-flash-lite-latest:generateContent';

/** Tests sans réseau : les réponses de Gemini sont simulées. */
describe('IaService', () => {
  let http: HttpTestingController;
  let ia: IaService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    ia = TestBed.inject(IaService);
  });

  afterEach(() => http.verify());

  const requeteGemini = () => vi.waitFor(() => http.expectOne(URL_GEMINI));

  it('exécute les outils demandés puis renvoie le texte final', async () => {
    const outil: OutilIa = {
      nom: 'mes_amendes',
      description: 'Amendes',
      executer: vi.fn().mockResolvedValue([{ livre: 'L’Étranger', montant: '15 DH' }]),
    };
    const reponse = ia.discuter(
      'système',
      [{ role: 'utilisateur', texte: 'Mes amendes ?' }],
      [outil],
    );

    // 1er tour : le modèle demande l'outil (avec un champ inconnu à renvoyer tel quel).
    const appel = await requeteGemini();
    const corps1 = appel.request.body as GeminiRequete;
    expect(corps1.tools?.[0].functionDeclarations[0].name).toBe('mes_amendes');
    expect(corps1.contents).toEqual([{ role: 'user', parts: [{ text: 'Mes amendes ?' }] }]);
    appel.flush({
      candidates: [
        {
          content: {
            role: 'model',
            parts: [
              {
                functionCall: { id: 'c1', name: 'mes_amendes', args: {} },
                thoughtSignature: 'sig',
              },
            ],
          },
        },
      ],
    });

    // 2e tour : le résultat de l'outil est renvoyé avec le même id ; le modèle répond.
    const suite = await requeteGemini();
    const corps2 = suite.request.body as GeminiRequete;
    expect(corps2.contents[1].parts[0]['thoughtSignature']).toBe('sig');
    expect(corps2.contents[2]).toEqual({
      role: 'user',
      parts: [
        {
          functionResponse: {
            id: 'c1',
            name: 'mes_amendes',
            response: { resultat: [{ livre: 'L’Étranger', montant: '15 DH' }] },
          },
        },
      ],
    });
    suite.flush({
      candidates: [
        {
          content: {
            role: 'model',
            parts: [{ text: 'réflexion', thought: true }, { text: 'Vous devez 15 DH.' }],
          },
        },
      ],
    });

    await expect(reponse).resolves.toBe('Vous devez 15 DH.');
    expect(outil.executer).toHaveBeenCalledOnce();
  });

  it('renvoie une erreur d’outil au modèle au lieu d’échouer', async () => {
    const outil: OutilIa = {
      nom: 'mes_emprunts',
      description: 'Emprunts',
      executer: vi.fn().mockRejectedValue(new Error('réseau')),
    };
    const reponse = ia.discuter('s', [{ role: 'utilisateur', texte: 'q' }], [outil]);
    (await requeteGemini()).flush({
      candidates: [
        { content: { role: 'model', parts: [{ functionCall: { name: 'mes_emprunts' } }] } },
      ],
    });
    const suite = await requeteGemini();
    const corps = suite.request.body as GeminiRequete;
    expect(corps.contents[2].parts[0].functionResponse?.response).toEqual({
      erreur: 'Impossible de lire ces données pour le moment.',
    });
    suite.flush({ candidates: [{ content: { role: 'model', parts: [{ text: 'Désolé.' }] } }] });
    await expect(reponse).resolves.toBe('Désolé.');
  });

  it('lit une réponse JSON structurée', async () => {
    const reponse = ia.genererJson<{ a: number }>('s', 'd', { type: 'OBJECT' });
    const req = await requeteGemini();
    expect((req.request.body as GeminiRequete).generationConfig?.responseMimeType).toBe(
      'application/json',
    );
    req.flush({ candidates: [{ content: { role: 'model', parts: [{ text: '{"a":1}' }] } }] });
    await expect(reponse).resolves.toEqual({ a: 1 });
  });

  it('traduit une clé absente en message clair', async () => {
    const reponse = ia.genererJson('s', 'd', { type: 'OBJECT' });
    (await requeteGemini()).flush(
      { error: { message: 'API key not valid' } },
      { status: 400, statusText: 'Bad Request' },
    );
    await expect(reponse).rejects.toThrow(IaErreur);
    await expect(reponse).rejects.toThrow(/GEMINI_API_KEY/);
  });
});

describe('messageErreurIa', () => {
  const erreur = (status: number) => new HttpErrorResponse({ status });

  it('distingue les cas courants', () => {
    expect(messageErreurIa(erreur(0))).toMatch(/injoignable/);
    expect(messageErreurIa(erreur(403))).toMatch(/GEMINI_API_KEY/);
    expect(messageErreurIa(erreur(429))).toMatch(/Limite gratuite/);
    expect(messageErreurIa(erreur(404))).toMatch(/iaModele/);
    expect(messageErreurIa(erreur(503))).toMatch(/surchargé/);
  });
});

describe('valider (description de livre)', () => {
  const categories = ['Roman', 'Science-fiction'];

  it('garde une catégorie de la liste, sans tenir compte de la casse', () => {
    expect(
      valider({ description: ' Texte. ', categorie: 'roman', livre_connu: true }, categories),
    ).toEqual({ description: 'Texte.', categorie: 'Roman', confiance: 'haute' });
  });

  it('écarte une catégorie inventée et met la confiance à faible par défaut', () => {
    expect(valider({ description: 'Texte.', categorie: 'Poésie' }, categories)).toEqual({
      description: 'Texte.',
      categorie: null,
      confiance: 'faible',
    });
  });

  it('refuse une description vide', () => {
    expect(() => valider({ description: '  ', categorie: 'Roman' }, categories)).toThrow(IaErreur);
  });
});
