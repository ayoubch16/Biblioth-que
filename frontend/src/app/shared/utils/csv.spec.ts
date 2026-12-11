import { versCsv } from './csv';

describe('versCsv', () => {
  it('sépare les colonnes par « ; » et les lignes par CRLF', () => {
    expect(versCsv(['A', 'B'], [[1, 'x']])).toBe('A;B\r\n1;x');
  });

  it('échappe les guillemets, points-virgules et retours à la ligne', () => {
    expect(versCsv(['T'], [['Il a dit "oui"'], ['a;b'], ['l1\nl2']])).toBe(
      'T\r\n"Il a dit ""oui"""\r\n"a;b"\r\n"l1\nl2"',
    );
  });

  it('écrit une cellule vide pour null et undefined', () => {
    expect(versCsv(['A', 'B', 'C'], [[null, undefined, false]])).toBe('A;B;C\r\n;;false');
  });

  it('conserve les accents', () => {
    expect(versCsv(['État'], [['Abîmé']])).toBe('État\r\nAbîmé');
  });
});
