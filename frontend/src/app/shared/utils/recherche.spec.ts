import { matchesRecherche, normaliser, valeurSaisie } from './recherche';

describe('recherche', () => {
  describe('normaliser', () => {
    it('met en minuscules, retire les accents et les espaces autour', () => {
      expect(normaliser('  Éditions Gallimard ')).toBe('editions gallimard');
      expect(normaliser('Ça ÔTE les CÉDILLES')).toBe('ca ote les cedilles');
    });

    it('laisse le texte arabe intact', () => {
      expect(normaliser('الغريب')).toBe('الغريب');
    });
  });

  describe('matchesRecherche', () => {
    it('accepte tout quand le terme est vide ou ne contient que des espaces', () => {
      expect(matchesRecherche('', 'Camus')).toBe(true);
      expect(matchesRecherche('   ', 'Camus')).toBe(true);
    });

    it('trouve le terme dans l’un des textes, sans tenir compte des accents ni de la casse', () => {
      expect(matchesRecherche('etranger', 'L’Étranger', 'Albert Camus')).toBe(true);
      expect(matchesRecherche('CAMUS', 'L’Étranger', 'Albert Camus')).toBe(true);
    });

    it('ignore les textes null ou undefined', () => {
      expect(matchesRecherche('camus', null, undefined, 'Albert Camus')).toBe(true);
      expect(matchesRecherche('camus', null, undefined)).toBe(false);
    });

    it('renvoie false quand aucun texte ne correspond', () => {
      expect(matchesRecherche('hugo', 'L’Étranger', 'Albert Camus')).toBe(false);
    });
  });

  it('valeurSaisie lit la valeur du champ à partir de l’événement', () => {
    const input = document.createElement('input');
    input.value = 'Dune';
    const event = new Event('input');
    Object.defineProperty(event, 'target', { value: input });
    expect(valeurSaisie(event)).toBe('Dune');
  });
});
