import { TestBed } from '@angular/core/testing';
import { LangueService } from '../../core/i18n/langue.service';
import { DateLanguePipe, formaterDate } from './date-langue.pipe';

describe('dateLangue', () => {
  afterEach(() => {
    TestBed.inject(LangueService).choisir('fr');
    localStorage.clear();
  });

  describe('formaterDate (français)', () => {
    it('format par défaut « d MMM y »', () => {
      expect(formaterDate('2026-03-05')).toBe('5 mars 2026');
    });

    it('mois en toutes lettres', () => {
      expect(formaterDate('2026-02-14', 'd MMMM y')).toBe('14 février 2026');
      expect(formaterDate('2026-12-01', 'd MMMM')).toBe('1 décembre');
    });

    it('avec l’heure : « à » ou « , » selon le format', () => {
      const d = new Date(2026, 2, 5, 9, 7);
      expect(formaterDate(d, 'd MMMM y à HH:mm')).toBe('5 mars 2026 à 09:07');
      expect(formaterDate(d, 'd MMM y, HH:mm')).toBe('5 mars 2026, 09:07');
    });

    it('jour de la semaine', () => {
      const d = new Date(2026, 2, 5, 18, 30);
      expect(formaterDate(d, 'EEEE d MMMM y à HH:mm')).toBe('jeudi 5 mars 2026 à 18:30');
    });

    it('lit une date seule à midi : pas de décalage d’un jour selon le fuseau', () => {
      expect(formaterDate('2026-01-01', 'd MMMM y')).toBe('1 janvier 2026');
      expect(formaterDate('2026-12-31', 'd MMMM y')).toBe('31 décembre 2026');
    });

    it('format inconnu : repli sur le format par défaut', () => {
      expect(formaterDate('2026-03-05', 'yyyy/MM/dd')).toBe('5 mars 2026');
    });

    it('valeur vide ou invalide : chaîne vide', () => {
      expect(formaterDate(null)).toBe('');
      expect(formaterDate(undefined)).toBe('');
      expect(formaterDate('')).toBe('');
      expect(formaterDate('pas une date')).toBe('');
    });
  });

  it('en arabe : mois arabe et liaison « في » avant l’heure', () => {
    TestBed.inject(LangueService).choisir('ar');
    expect(formaterDate('2026-03-05', 'd MMMM y')).toContain('مارس');
    const avecHeure = formaterDate(new Date(2026, 2, 5, 9, 7), 'd MMMM y à HH:mm');
    expect(avecHeure).toContain(' في ');
    expect(avecHeure).not.toContain(' à ');
  });

  it('le pipe délègue à formaterDate', () => {
    const pipe = new DateLanguePipe();
    expect(pipe.transform('2026-03-05')).toBe('5 mars 2026');
    expect(pipe.transform('2026-03-05', 'd MMMM')).toBe('5 mars');
    expect(pipe.transform(null)).toBe('');
  });
});
