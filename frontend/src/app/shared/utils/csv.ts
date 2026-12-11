/**
 * Export CSV pour Excel en français : séparateur « ; » (la virgule est le
 * séparateur décimal), fin de ligne CRLF et BOM UTF-8 pour que les accents
 * s'affichent correctement à l'ouverture.
 */
const SEPARATEUR = ';';
const BOM = '\uFEFF';

export type CelluleCsv = string | number | boolean | null | undefined;

/** Échappe une cellule : guillemets doublés, cellule entourée si nécessaire. */
function cellule(valeur: CelluleCsv): string {
  const texte = valeur == null ? '' : String(valeur);
  return /[";\r\n]/.test(texte) ? `"${texte.replace(/"/g, '""')}"` : texte;
}

/** Construit le contenu CSV (sans BOM). */
export function versCsv(
  entetes: readonly string[],
  lignes: readonly (readonly CelluleCsv[])[],
): string {
  return [entetes, ...lignes].map((l) => l.map(cellule).join(SEPARATEUR)).join('\r\n');
}

/** Déclenche le téléchargement d'un fichier CSV dans le navigateur. */
export function telechargerCsv(
  nomFichier: string,
  entetes: readonly string[],
  lignes: readonly (readonly CelluleCsv[])[],
): void {
  const blob = new Blob([BOM + versCsv(entetes, lignes)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = nomFichier;
  lien.click();
  // Libère la mémoire une fois le téléchargement lancé
  setTimeout(() => URL.revokeObjectURL(url));
}
