import { Pipe, PipeTransform } from '@angular/core';
import { Auteur } from '../../core/models';
import { langueCourante, traduire } from '../../core/i18n/langue.service';

/** Nom d'un auteur dans la langue affichée : nom arabe si renseigné, sinon français. */
export function nomAuteur(a: Auteur): string {
  const arabe = langueCourante() === 'ar';
  const prenom = arabe && a.prenom_ar ? a.prenom_ar : a.prenom;
  const nom = arabe && a.nom_ar ? a.nom_ar : a.nom;
  return `${prenom} ${nom}`;
}

/**
 * Liste lisible d'auteurs : « Andrew Hunt et David Thomas » (« ، » et « و » en arabe).
 * Impur : la langue change sans que la liste change.
 */
@Pipe({ name: 'auteurs', pure: false })
export class AuteursPipe implements PipeTransform {
  transform(auteurs: readonly (Auteur | string)[] | null | undefined): string {
    const arabe = langueCourante() === 'ar';
    const noms = (auteurs ?? []).map((a) => (typeof a === 'string' ? a : nomAuteur(a)));
    if (noms.length === 0) return traduire('Auteur inconnu');
    if (noms.length === 1) return noms[0];
    return `${noms.slice(0, -1).join(arabe ? '، ' : ', ')} ${traduire('et')} ${noms[noms.length - 1]}`;
  }
}
