/** Utilitaires de dates (format ISO "AAAA-MM-JJ", heure locale). */

import { traduire } from '../../core/i18n/langue.service';

const pad = (n: number) => String(n).padStart(2, '0');

/** Date locale → "AAAA-MM-JJ" (sans passer par l'UTC, qui décalerait d'un jour). */
export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Date du jour au format ISO. */
export function aujourdhui(): string {
  return isoDate(new Date());
}

/** Date du jour + `jours` (objet Date, pour un datepicker). */
export function dansJours(jours: number): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + jours);
  return d;
}

/** Nombre de jours de `debut` à `fin` (négatif si `fin` est avant `debut`). */
export function joursEntre(debut: string, fin: string): number {
  const utc = (iso: string) => {
    const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((utc(fin) - utc(debut)) / 86_400_000);
}

/** « 1 jour », « 3 jours ». */
/** Nombre suivi du mot accordé, dans la langue affichée : « 3 amendes » / « 3 غرامات ». */
export const pluriel = (n: number, mot: string) =>
  `${n} ${traduire(Math.abs(n) > 1 ? `${mot}s` : mot)}`;
