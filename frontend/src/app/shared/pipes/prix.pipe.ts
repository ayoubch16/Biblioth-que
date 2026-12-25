import { Pipe, PipeTransform } from '@angular/core';
import { Langue, langueCourante } from '../../core/i18n/langue.service';

const FORMAT = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** Symbole de la devise selon la langue : « DH » en français, « درهم » en arabe. */
const DEVISE: Record<Langue, string> = { fr: 'DH', ar: 'درهم' };

/**
 * Formate un montant : 120 → « 120 DH » (ou « 120 درهم » en arabe), 37.5 → « 37,5 DH ».
 * La langue par défaut est la langue affichée ; utilisable hors template.
 */
export const formatPrix = (valeur: number, langue: Langue = langueCourante()): string =>
  `${FORMAT.format(valeur)} ${DEVISE[langue]}`;

/** Pipe de formatage des montants ; null → texte de remplacement (« — » par défaut). */
@Pipe({ name: 'prix', pure: false })
export class PrixPipe implements PipeTransform {
  transform(valeur: number | null | undefined, siVide = '—'): string {
    return valeur === null || valeur === undefined ? siVide : formatPrix(valeur);
  }
}
