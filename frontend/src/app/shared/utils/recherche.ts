/** Minuscules sans accents : « Éditions » et « editions » se correspondent. */
export const normaliser = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

/** true si le terme est vide ou contenu dans l'un des textes (recherche côté client). */
export function matchesRecherche(terme: string, ...textes: (string | null | undefined)[]): boolean {
  const t = normaliser(terme);
  return !t || textes.some((x) => x != null && normaliser(x).includes(t));
}

/** Valeur d'un champ de saisie à partir de son événement `input`. */
export const valeurSaisie = (event: Event) => (event.target as HTMLInputElement).value;
