import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { LangueService } from '../i18n/langue.service';
import { API_PATHS, apiUrl } from './api-endpoints';
import { erreurHttp, messageErreur, statutErreur } from './api-error';
import { GESTION_ERREUR_GLOBALE, sansGestionErreur } from './http-context';
import { toHttpParams } from './http-params';

const erreur = (status: number, error: unknown = null) =>
  new HttpErrorResponse({ status, error, url: '/api/test' });

describe('helpers de l’API', () => {
  afterEach(() => {
    TestBed.inject(LangueService).choisir('fr');
    localStorage.clear();
  });

  describe('apiUrl', () => {
    it('préfixe le chemin par apiUrl et remplace les paramètres', () => {
      expect(apiUrl(API_PATHS.livres.liste)).toBe('/api/livres');
      expect(apiUrl(API_PATHS.livres.detail, { id: 4 })).toBe('/api/livres/4');
      expect(apiUrl(API_PATHS.reservations.detail, { id_utilisateur: 7, id_livre: 12 })).toBe(
        '/api/reservations/7/12',
      );
    });

    it('encode les paramètres (code-barres avec caractères spéciaux)', () => {
      expect(apiUrl(API_PATHS.exemplaires.detail, { code_barre: 'BIB 01/A' })).toBe(
        '/api/exemplaires/BIB%2001%2FA',
      );
    });
  });

  describe('toHttpParams', () => {
    it('garde les filtres renseignés, convertis en texte', () => {
      const p = toHttpParams({ q: 'camus', page: 2, disponible: true, zero: 0, faux: false });
      expect(p.get('q')).toBe('camus');
      expect(p.get('page')).toBe('2');
      expect(p.get('disponible')).toBe('true');
      expect(p.get('zero')).toBe('0');
      expect(p.get('faux')).toBe('false');
    });

    it('ignore undefined, null et la chaîne vide', () => {
      const p = toHttpParams({ q: '', categorie: null, auteur: undefined, page: 1 });
      expect(p.keys()).toEqual(['page']);
    });

    it('sans filtres : aucun paramètre', () => {
      expect(toHttpParams().keys()).toEqual([]);
    });
  });

  describe('messageErreur', () => {
    it('reprend le detail texte de FastAPI', () => {
      expect(messageErreur(erreur(409, { detail: 'Exemplaire déjà emprunté' }))).toBe(
        'Exemplaire déjà emprunté',
      );
    });

    it('traduit le detail en arabe quand il est connu', () => {
      TestBed.inject(LangueService).choisir('ar');
      expect(messageErreur(erreur(404, { detail: 'Livre introuvable' }))).toBe('الكتاب غير موجود');
    });

    it('erreurs de validation 422 : champ (sans « body ») et message, séparés par « · »', () => {
      const e = erreur(422, {
        detail: [
          { loc: ['body', 'email'], msg: 'adresse invalide' },
          { loc: ['body', 'adresse', 'ville'], msg: 'obligatoire' },
          { msg: 'règle globale' },
        ],
      });
      expect(messageErreur(e)).toBe(
        'email : adresse invalide · adresse.ville : obligatoire · règle globale',
      );
    });

    it('sans detail : message générique selon le code HTTP', () => {
      expect(messageErreur(erreur(0))).toBe(
        'Impossible de joindre le serveur. Vérifiez votre connexion.',
      );
      expect(messageErreur(erreur(403))).toBe(
        'Vous n’avez pas les droits pour effectuer cette action.',
      );
      expect(messageErreur(erreur(404))).toBe('Élément introuvable.');
      expect(messageErreur(erreur(500))).toBe('Erreur du serveur. Réessayez plus tard.');
    });

    it('code non prévu : « Erreur <code> »', () => {
      expect(messageErreur(erreur(418))).toBe('Erreur 418');
    });

    it('erreur qui n’est pas HTTP : message inattendu', () => {
      expect(messageErreur(new Error('boum'))).toBe('Une erreur inattendue est survenue.');
      expect(messageErreur(null)).toBe('Une erreur inattendue est survenue.');
    });

    it('les messages génériques suivent la langue', () => {
      TestBed.inject(LangueService).choisir('ar');
      expect(messageErreur(erreur(404))).toBe('العنصر غير موجود.');
    });
  });

  describe('erreurHttp et statutErreur', () => {
    it('retrouvent l’erreur HTTP directe ou encapsulée dans « cause » (resource())', () => {
      const http = erreur(404);
      const enveloppe = new Error('resource', { cause: http });
      expect(erreurHttp(http)).toBe(http);
      expect(erreurHttp(enveloppe)).toBe(http);
      expect(statutErreur(enveloppe)).toBe(404);
    });

    it('null quand ce n’est pas une erreur HTTP', () => {
      expect(erreurHttp(new Error('x'))).toBeNull();
      expect(erreurHttp(undefined)).toBeNull();
      expect(statutErreur('texte')).toBeNull();
    });

    it('statut 0 pour une erreur réseau', () => {
      expect(statutErreur(erreur(0))).toBe(0);
    });
  });

  describe('contexte HTTP', () => {
    it('la gestion globale des erreurs est active par défaut et désactivable', () => {
      expect(sansGestionErreur().get(GESTION_ERREUR_GLOBALE)).toBe(false);
      expect(GESTION_ERREUR_GLOBALE.defaultValue()).toBe(true);
    });
  });
});
