import { TestBed } from '@angular/core/testing';
import { LangueService } from '../../core/i18n/langue.service';
import { amende, emprunt } from '../../testing/fabriques';
import { amendeEstimee, echeanceEmprunt, lienRelance, messageRetour } from './emprunts';

describe('emprunts', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 2, 20, 10, 0)); // 20 mars 2026
  });

  afterEach(() => {
    vi.useRealTimers();
    TestBed.inject(LangueService).choisir('fr');
    localStorage.clear();
  });

  describe('echeanceEmprunt', () => {
    it('rendu à temps : « Rendu », ton neutre', () => {
      const e = emprunt({ date_retour_effective: '2026-03-15' });
      expect(echeanceEmprunt(e)).toEqual({ libelle: 'Rendu', ton: 'neutral', icone: 'task_alt' });
    });

    it('rendu en retard : nombre de jours de retard, ton avertissement', () => {
      const e = emprunt({ date_retour_effective: '2026-04-01', jours_retard: 3 });
      const info = echeanceEmprunt(e);
      expect(info.libelle).toBe('Rendu avec 3 jours de retard');
      expect(info.ton).toBe('warning');
    });

    it('en retard et pas rendu : ton danger', () => {
      const e = emprunt({ en_retard: true, jours_retard: 1 });
      expect(echeanceEmprunt(e)).toEqual({
        libelle: 'En retard de 1 jour',
        ton: 'danger',
        icone: 'warning',
      });
    });

    it('à rendre aujourd’hui', () => {
      const info = echeanceEmprunt(emprunt({ date_retour_prevue: '2026-03-20' }));
      expect(info.libelle).toBe('À rendre aujourd’hui');
      expect(info.ton).toBe('warning');
    });

    it('échéance proche (≤ 3 jours) : avertissement, singulier pour 1 jour', () => {
      expect(echeanceEmprunt(emprunt({ date_retour_prevue: '2026-03-21' }))).toMatchObject({
        libelle: '1 jour restant',
        ton: 'warning',
      });
      expect(echeanceEmprunt(emprunt({ date_retour_prevue: '2026-03-23' }))).toMatchObject({
        libelle: '3 jours restants',
        ton: 'warning',
      });
    });

    it('échéance lointaine : dans les temps (succès)', () => {
      expect(echeanceEmprunt(emprunt({ date_retour_prevue: '2026-03-29' }))).toMatchObject({
        libelle: '9 jours restants',
        ton: 'success',
        icone: 'schedule',
      });
    });

    it('traduit le libellé en arabe', () => {
      const e = emprunt({ date_retour_effective: '2026-03-15' });
      TestBed.inject(LangueService).choisir('ar');
      expect(echeanceEmprunt(e).libelle).not.toBe('Rendu');
    });
  });

  describe('amendeEstimee', () => {
    it('5 DH par jour de retard pour un emprunt en retard', () => {
      expect(amendeEstimee(emprunt({ en_retard: true, jours_retard: 4 }))).toBe(20);
    });

    it('0 quand l’emprunt n’est pas en retard', () => {
      expect(amendeEstimee(emprunt({ en_retard: false, jours_retard: 0 }))).toBe(0);
    });
  });

  describe('messageRetour', () => {
    it('sans amende : simple confirmation avec le titre', () => {
      expect(messageRetour({ emprunt: emprunt(), amende: null })).toBe(
        'Retour de « L’Étranger » enregistré.',
      );
    });

    it('avec amende : jours de retard et montant', () => {
      const message = messageRetour({
        emprunt: emprunt({ en_retard: true, jours_retard: 3 }),
        amende: amende({ montant: 15 }),
      });
      expect(message).toContain('« L’Étranger »');
      expect(message).toContain('3 jours de retard');
      expect(message).toContain('15 DH');
    });
  });

  describe('lienRelance', () => {
    it('construit un lien mailto vers l’adhérent avec sujet et corps encodés', () => {
      const e = emprunt({ en_retard: true, jours_retard: 2 });
      const lien = lienRelance(e);
      expect(lien.startsWith('mailto:salma@exemple.ma?subject=')).toBe(true);

      const params = new URLSearchParams(lien.split('?')[1]);
      expect(params.get('subject')).toBe('Relance : retour de « L’Étranger »');
      const corps = params.get('body') ?? '';
      expect(corps).toContain('Bonjour Salma,');
      expect(corps).toContain('BIB-001-01');
      expect(corps).toContain('il y a 2 jours');
      expect(corps).toContain('10 DH à ce jour');
    });
  });
});
