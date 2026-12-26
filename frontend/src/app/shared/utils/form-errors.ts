import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { traduire, traduireAvec } from '../../core/i18n/langue.service';

/** Message d'erreur en français pour le premier problème d'un champ de formulaire. */
export function messageErreurChamp(control: AbstractControl | null): string {
  const e = control?.errors;
  if (!e) return '';
  if (e['required']) return traduire('Ce champ est obligatoire');
  if (e['email']) return traduire('Adresse e-mail invalide');
  if (e['minlength']) {
    return traduireAvec('Au moins {n} caractères', { n: (e['minlength'] as { requiredLength: number }).requiredLength });
  }
  if (e['maxlength']) {
    return traduireAvec('Au plus {n} caractères', { n: (e['maxlength'] as { requiredLength: number }).requiredLength });
  }
  if (e['min']) return traduireAvec('Valeur minimale : {min}', { min: (e['min'] as { min: number }).min });
  if (e['max']) return traduireAvec('Valeur maximale : {max}', { max: (e['max'] as { max: number }).max });
  if (e['pattern']) return traduire('Format invalide');
  if (e['motsDePasseDifferents']) return traduire('Les mots de passe ne correspondent pas');
  return traduire('Valeur invalide');
}

/**
 * Validateur de groupe : `confirmation` doit être égal à `motDePasse`.
 * L'erreur est posée sur le champ de confirmation pour s'afficher sous celui-ci.
 */
export function motsDePasseIdentiques(motDePasse: string, confirmation: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const mdp = group.get(motDePasse);
    const conf = group.get(confirmation);
    if (!mdp || !conf) return null;
    const differents = conf.value !== '' && mdp.value !== conf.value;
    const autres = { ...conf.errors };
    delete autres['motsDePasseDifferents'];
    conf.setErrors(
      differents
        ? { ...autres, motsDePasseDifferents: true }
        : Object.keys(autres).length
          ? autres
          : null,
    );
    return null;
  };
}
