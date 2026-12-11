import { Pipe, PipeTransform } from '@angular/core';
import { DEVISE_SYMBOLE } from '../../core/config/app.constants';

const FORMAT = new Intl.NumberFormat('fr-FR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** Formate un montant : 120 → « 120 DH », 37.5 → « 37,5 DH ». Utilisable hors template. */
export const formatPrix = (valeur: number): string => `${FORMAT.format(valeur)} ${DEVISE_SYMBOLE}`;

/** Pipe de formatage des montants ; null → texte de remplacement (« — » par défaut). */
@Pipe({ name: 'prix' })
export class PrixPipe implements PipeTransform {
  transform(valeur: number | null | undefined, siVide = '—'): string {
    return valeur === null || valeur === undefined ? siVide : formatPrix(valeur);
  }
}
