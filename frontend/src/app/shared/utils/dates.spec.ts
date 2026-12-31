import { TestBed } from '@angular/core/testing';
import { LangueService, traduire } from '../../core/i18n/langue.service';
import { aujourdhui, dansJours, isoDate, joursEntre, pluriel } from './dates';

describe('dates', () => {
  afterEach(() => {
    vi.useRealTimers();
    TestBed.inject(LangueService).choisir('fr');
    localStorage.clear();
  });

  describe('isoDate', () => {
    it('formate une date locale en AAAA-MM-JJ avec des zéros', () => {
      expect(isoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
      expect(isoDate(new Date(2026, 11, 31))).toBe('2026-12-31');
    });

    it('ne décale pas la date à minuit (pas de passage par l’UTC)', () => {
      expect(isoDate(new Date(2026, 2, 1, 0, 0, 0))).toBe('2026-03-01');
      expect(isoDate(new Date(2026, 2, 1, 23, 59, 59))).toBe('2026-03-01');
    });
  });

  it('aujourdhui renvoie la date du jour', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 4, 17, 15, 30));
    expect(aujourdhui()).toBe('2026-05-17');
  });

  it('dansJours ajoute des jours à minuit, en passant les fins de mois', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 30, 18, 0));
    const d = dansJours(3);
    expect(isoDate(d)).toBe('2026-02-02');
    expect([d.getHours(), d.getMinutes(), d.getSeconds()]).toEqual([0, 0, 0]);
    expect(isoDate(dansJours(-30))).toBe('2025-12-31');
  });

  describe('joursEntre', () => {
    it('compte les jours entre deux dates ISO', () => {
      expect(joursEntre('2026-03-01', '2026-03-29')).toBe(28);
      expect(joursEntre('2026-03-01', '2026-03-01')).toBe(0);
    });

    it('est négatif quand la fin est avant le début', () => {
      expect(joursEntre('2026-03-10', '2026-03-07')).toBe(-3);
    });

    it('gère les années bissextiles et ignore l’heure', () => {
      expect(joursEntre('2028-02-28', '2028-03-01')).toBe(2);
      expect(joursEntre('2026-02-28', '2026-03-01')).toBe(1);
      expect(joursEntre('2026-03-01T23:00:00', '2026-03-02T01:00:00')).toBe(1);
    });

    it('ne dépend pas du changement d’heure', () => {
      // Passage à l’heure d’été en Europe fin mars : toujours 1 jour exact.
      expect(joursEntre('2026-03-28', '2026-03-29')).toBe(1);
      expect(joursEntre('2026-03-29', '2026-03-30')).toBe(1);
    });
  });

  describe('pluriel', () => {
    it('accorde le mot avec le nombre', () => {
      expect(pluriel(1, 'jour')).toBe('1 jour');
      expect(pluriel(3, 'jour')).toBe('3 jours');
      expect(pluriel(0, 'jour')).toBe('0 jour');
    });

    it('utilise la valeur absolue (−2 jours)', () => {
      expect(pluriel(-2, 'jour')).toBe('-2 jours');
      expect(pluriel(-1, 'jour')).toBe('-1 jour');
    });

    it('traduit le mot en arabe', () => {
      TestBed.inject(LangueService).choisir('ar');
      expect(pluriel(3, 'jour')).toBe(`3 ${traduire('jours')}`);
    });
  });
});
