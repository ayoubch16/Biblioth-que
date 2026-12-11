import { Pipe, PipeTransform } from '@angular/core';
import { pluriel } from '../utils/dates';

/**
 * Accorde un mot avec un nombre : {{ 3 | pluriel: 'amende' }} → « 3 amendes ».
 * Mots composés : {{ n | pluriel: 'prête' : 'à retirer' }} → « 2 prêtes à retirer ».
 */
@Pipe({ name: 'pluriel' })
export class PlurielPipe implements PipeTransform {
  transform(n: number, mot: string, suite = ''): string {
    return suite ? `${pluriel(n, mot)} ${suite}` : pluriel(n, mot);
  }
}
