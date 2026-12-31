import { TestBed } from '@angular/core/testing';
import { LangueService, traduire } from '../../core/i18n/langue.service';
import { Auteur } from '../../core/models';
import { AuteursPipe, nomAuteur } from './auteurs.pipe';

const camus = {
  id_auteur: 1,
  prenom: 'Albert',
  nom: 'Camus',
  prenom_ar: 'ألبير',
  nom_ar: 'كامو',
} as Auteur;
const hugo = {
  id_auteur: 2,
  prenom: 'Victor',
  nom: 'Hugo',
  prenom_ar: null,
  nom_ar: null,
} as Auteur;
const zola = { id_auteur: 3, prenom: 'Émile', nom: 'Zola' } as Auteur;

describe('auteurs', () => {
  const pipe = new AuteursPipe();

  afterEach(() => {
    TestBed.inject(LangueService).choisir('fr');
    localStorage.clear();
  });

  describe('nomAuteur', () => {
    it('prénom puis nom en français', () => {
      expect(nomAuteur(camus)).toBe('Albert Camus');
    });

    it('version arabe si elle existe, sinon repli sur le français', () => {
      TestBed.inject(LangueService).choisir('ar');
      expect(nomAuteur(camus)).toBe('ألبير كامو');
      expect(nomAuteur(hugo)).toBe('Victor Hugo');
    });
  });

  describe('AuteursPipe', () => {
    it('« Auteur inconnu » pour une liste vide ou absente', () => {
      expect(pipe.transform([])).toBe('Auteur inconnu');
      expect(pipe.transform(null)).toBe('Auteur inconnu');
      expect(pipe.transform(undefined)).toBe('Auteur inconnu');
    });

    it('un seul auteur', () => {
      expect(pipe.transform([camus])).toBe('Albert Camus');
    });

    it('deux auteurs : « A et B »', () => {
      expect(pipe.transform([camus, hugo])).toBe('Albert Camus et Victor Hugo');
    });

    it('trois auteurs : virgules puis « et »', () => {
      expect(pipe.transform([camus, hugo, zola])).toBe('Albert Camus, Victor Hugo et Émile Zola');
    });

    it('accepte aussi des noms déjà formatés (LivreResume.auteurs)', () => {
      expect(pipe.transform(['Albert Camus', 'Victor Hugo'])).toBe('Albert Camus et Victor Hugo');
    });

    it('en arabe : séparateur « ، » et conjonction traduite', () => {
      TestBed.inject(LangueService).choisir('ar');
      expect(pipe.transform([camus, hugo, zola])).toBe(
        `ألبير كامو، Victor Hugo ${traduire('et')} Émile Zola`,
      );
    });
  });
});
