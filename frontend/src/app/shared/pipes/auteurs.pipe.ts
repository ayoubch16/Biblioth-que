import { Pipe, PipeTransform } from '@angular/core';
import { Auteur } from '../../core/models';

/** Liste lisible d'auteurs : objets Auteur ou noms déjà formatés → « Andrew Hunt et David Thomas ». */
@Pipe({ name: 'auteurs' })
export class AuteursPipe implements PipeTransform {
  transform(auteurs: readonly (Auteur | string)[] | null | undefined): string {
    const noms = (auteurs ?? []).map((a) => (typeof a === 'string' ? a : `${a.prenom} ${a.nom}`));
    if (noms.length <= 1) return noms[0] ?? 'Auteur inconnu';
    return `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}`;
  }
}
