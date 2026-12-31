import { TestBed } from '@angular/core/testing';
import { LangueService } from '../../core/i18n/langue.service';
import { PrixPipe, formatPrix } from './prix.pipe';

describe('prix', () => {
  afterEach(() => {
    TestBed.inject(LangueService).choisir('fr');
    localStorage.clear();
  });

  describe('formatPrix', () => {
    it('montant entier en dirhams', () => {
      expect(formatPrix(120)).toBe('120 DH');
      expect(formatPrix(0)).toBe('0 DH');
    });

    it('virgule décimale à la française, deux chiffres au plus', () => {
      expect(formatPrix(37.5)).toBe('37,5 DH');
      expect(formatPrix(152.02)).toBe('152,02 DH');
      expect(formatPrix(9.999)).toBe('10 DH');
    });

    it('sépare les milliers par une espace', () => {
      expect(formatPrix(1234.5)).toMatch(/^1\s234,5 DH$/);
    });

    it('devise en arabe : « درهم »', () => {
      expect(formatPrix(120, 'ar')).toBe('120 درهم');
    });

    it('suit la langue affichée par défaut', () => {
      TestBed.inject(LangueService).choisir('ar');
      expect(formatPrix(50)).toBe('50 درهم');
    });
  });

  describe('PrixPipe', () => {
    const pipe = new PrixPipe();

    it('formate un montant', () => {
      expect(pipe.transform(25)).toBe('25 DH');
    });

    it('affiche « — » pour une valeur absente, ou le texte fourni', () => {
      expect(pipe.transform(null)).toBe('—');
      expect(pipe.transform(undefined)).toBe('—');
      expect(pipe.transform(null, 'Non vendu')).toBe('Non vendu');
    });

    it('0 est un vrai montant, pas une valeur absente', () => {
      expect(pipe.transform(0)).toBe('0 DH');
    });
  });
});
