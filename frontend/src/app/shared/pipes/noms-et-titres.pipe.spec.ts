import { TestBed } from '@angular/core/testing';
import { LangueService, traduire } from '../../core/i18n/langue.service';
import { NomCompletPipe, nomComplet } from './nom-complet.pipe';
import { PlurielPipe } from './pluriel.pipe';
import { TitreLivrePipe, titreDuLivre } from './titre-livre.pipe';
import { TraduirePipe } from './traduire.pipe';

/** Pipes simples qui choisissent la version française ou arabe d'un texte. */
describe('pipes de langue', () => {
  const langue = () => TestBed.inject(LangueService);

  afterEach(() => {
    langue().choisir('fr');
    localStorage.clear();
  });

  describe('nomComplet', () => {
    const salma = { prenom: 'Salma', nom: 'Benali', prenom_ar: 'سلمى', nom_ar: 'بنعلي' };

    it('prénom puis nom, dans la langue affichée', () => {
      expect(nomComplet(salma)).toBe('Salma Benali');
      langue().choisir('ar');
      expect(nomComplet(salma)).toBe('سلمى بنعلي');
    });

    it('repli sur le français quand la version arabe manque (champ par champ)', () => {
      langue().choisir('ar');
      expect(nomComplet({ prenom: 'Salma', nom: 'Benali' })).toBe('Salma Benali');
      expect(nomComplet({ prenom: 'Salma', nom: 'Benali', prenom_ar: 'سلمى' })).toBe('سلمى Benali');
    });

    it('le pipe renvoie une chaîne vide sans personne', () => {
      const pipe = new NomCompletPipe();
      expect(pipe.transform(null)).toBe('');
      expect(pipe.transform(salma)).toBe('Salma Benali');
    });
  });

  describe('titreLivre', () => {
    it('titre arabe seulement en arabe et s’il est renseigné', () => {
      const livre = { titre: 'L’Étranger', titre_ar: 'الغريب' };
      expect(titreDuLivre(livre)).toBe('L’Étranger');
      langue().choisir('ar');
      expect(titreDuLivre(livre)).toBe('الغريب');
      expect(titreDuLivre({ titre: 'Dune', titre_ar: null })).toBe('Dune');
      expect(titreDuLivre({ titre: 'Dune', titre_ar: '' })).toBe('Dune');
    });

    it('le pipe renvoie une chaîne vide sans livre', () => {
      const pipe = new TitreLivrePipe();
      expect(pipe.transform(undefined)).toBe('');
      expect(pipe.transform({ titre: 'Dune' })).toBe('Dune');
    });
  });

  describe('traduire', () => {
    const pipe = new TraduirePipe();

    it('renvoie le texte français tel quel en français', () => {
      expect(pipe.transform('Catalogue')).toBe('Catalogue');
    });

    it('traduit en arabe, et garde le français sans traduction', () => {
      langue().choisir('ar');
      expect(pipe.transform('Catalogue')).toBe('الفهرس');
      expect(pipe.transform('Texte absent du dictionnaire')).toBe('Texte absent du dictionnaire');
    });

    it('chaîne vide pour null ou undefined', () => {
      expect(pipe.transform(null)).toBe('');
      expect(pipe.transform(undefined)).toBe('');
    });
  });

  describe('pluriel', () => {
    const pipe = new PlurielPipe();

    it('accorde le mot', () => {
      expect(pipe.transform(1, 'amende')).toBe('1 amende');
      expect(pipe.transform(3, 'amende')).toBe('3 amendes');
    });

    it('ajoute la suite d’un mot composé', () => {
      expect(pipe.transform(2, 'prête', 'à retirer')).toBe('2 prêtes à retirer');
    });

    it('traduit le mot en arabe', () => {
      langue().choisir('ar');
      expect(pipe.transform(3, 'amende')).toBe(`3 ${traduire('amendes')}`);
    });
  });
});
