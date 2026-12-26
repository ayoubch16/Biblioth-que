import { Pipe, PipeTransform } from '@angular/core';
import { langueCourante } from '../../core/i18n/langue.service';

interface Personne {
  prenom: string;
  nom: string;
  prenom_ar?: string | null;
  nom_ar?: string | null;
}

/** Prénom puis nom dans la langue affichée (version arabe si renseignée, sinon française). */
export function nomComplet(p: Personne): string {
  const arabe = langueCourante() === 'ar';
  const prenom = arabe && p.prenom_ar ? p.prenom_ar : p.prenom;
  const nom = arabe && p.nom_ar ? p.nom_ar : p.nom;
  return `${prenom} ${nom}`;
}

/** {{ utilisateur | nomComplet }} : impur, car la langue change sans que l'objet change. */
@Pipe({ name: 'nomComplet', pure: false })
export class NomCompletPipe implements PipeTransform {
  transform(p: Personne | null | undefined): string {
    return p ? nomComplet(p) : '';
  }
}
