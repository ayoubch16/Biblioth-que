import { Pipe, PipeTransform } from '@angular/core';
import { traduire } from '../../core/i18n/langue.service';

/** {{ 'Texte français' | traduire }} : renvoie le texte dans la langue affichée. */
@Pipe({ name: 'traduire', pure: false })
export class TraduirePipe implements PipeTransform {
  transform(texte: string | null | undefined): string {
    return texte ? traduire(texte) : '';
  }
}
