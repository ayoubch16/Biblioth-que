import { couleurCategorie, iconeCategorie } from './categorie';

describe('categorie', () => {
  describe('couleurCategorie', () => {
    it('associe les catégories 1 à 6 aux six teintes', () => {
      for (let id = 1; id <= 6; id++) {
        expect(couleurCategorie(id)).toBe(`var(--bib-cat-${id})`);
      }
    });

    it('revient à la première teinte après la sixième', () => {
      expect(couleurCategorie(7)).toBe('var(--bib-cat-1)');
      expect(couleurCategorie(12)).toBe('var(--bib-cat-6)');
      expect(couleurCategorie(13)).toBe('var(--bib-cat-1)');
    });

    it('utilise la couleur par défaut sans catégorie', () => {
      expect(couleurCategorie(null)).toBe('var(--bib-cat-default)');
      expect(couleurCategorie(undefined)).toBe('var(--bib-cat-default)');
      expect(couleurCategorie(0)).toBe('var(--bib-cat-default)');
    });
  });

  describe('iconeCategorie', () => {
    it.each([
      ['Roman', 'auto_stories'],
      ['Sciences', 'science'],
      ['Histoire', 'history_edu'],
      ['Informatique', 'terminal'],
      ['Philosophie', 'psychology'],
      ['Jeunesse', 'child_care'],
    ])('« %s » → %s', (nom, icone) => {
      expect(iconeCategorie(nom)).toBe(icone);
    });

    it('ne tient pas compte de la casse', () => {
      expect(iconeCategorie('ROMAN POLICIER')).toBe('auto_stories');
    });

    it('utilise l’icône livre pour une catégorie inconnue', () => {
      expect(iconeCategorie('Poésie')).toBe('menu_book');
      expect(iconeCategorie('')).toBe('menu_book');
    });
  });
});
