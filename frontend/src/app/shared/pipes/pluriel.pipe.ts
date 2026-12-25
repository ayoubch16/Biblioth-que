import { Pipe, PipeTransform } from '@angular/core';
import { pluriel } from '../utils/dates';

/**
 * Accorde un mot avec un nombre : {{ 3 | pluriel: 'amende' }} → « 3 amendes ».
 * Mots composés : {{ n | pluriel: 'prête' : 'à retirer' }} → « 2 prêtes à retirer ».
 */
// Impur : le mot change avec la langue affichée (sinon le résultat reste dans la langue du premier rendu).
@Pipe({ name: 'pluriel', pure: false })
export class PlurielPipe implements PipeTransform {
  transform(n: number, mot: string, suite = ''): string {
    return suite ? `${pluriel(n, mot)} ${suite}` : pluriel(n, mot);
  }
}
