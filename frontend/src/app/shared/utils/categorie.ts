/** Nombre de teintes de catégories définies dans les tokens (--bib-cat-1 … 6). */
const NB_TEINTES = 6;

/** Couleur (variable CSS) associée à une catégorie : stable et cohérente partout. */
export function couleurCategorie(idCategorie: number | null | undefined): string {
  if (!idCategorie) return 'var(--bib-cat-default)';
  return `var(--bib-cat-${((idCategorie - 1) % NB_TEINTES) + 1})`;
}

/** Icône Material Symbols évoquant une catégorie (repli : livre). */
export function iconeCategorie(nom: string): string {
  const n = nom.toLowerCase();
  if (n.includes('roman')) return 'auto_stories';
  if (n.includes('science')) return 'science';
  if (n.includes('histoire')) return 'history_edu';
  if (n.includes('informatique')) return 'terminal';
  if (n.includes('philo')) return 'psychology';
  if (n.includes('jeunesse')) return 'child_care';
  return 'menu_book';
}
