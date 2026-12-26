import { Pipe, PipeTransform } from '@angular/core';
import { langueCourante } from '../../core/i18n/langue.service';

/** Titre d'un livre dans la langue affichée : titre arabe si renseigné, sinon titre français. */
export function titreDuLivre(livre: { titre: string; titre_ar?: string | null }): string {
  return langueCourante() === 'ar' && livre.titre_ar ? livre.titre_ar : livre.titre;
}

/**
 * {{ livre | titreLivre }} → titre dans la langue de l'interface.
 * Impur : la langue change sans que l'objet change, il faut donc recalculer à chaque rendu.
 */
@Pipe({ name: 'titreLivre', pure: false })
export class TitreLivrePipe implements PipeTransform {
  transform(livre: { titre: string; titre_ar?: string | null } | null | undefined): string {
    return livre ? titreDuLivre(livre) : '';
  }
}
