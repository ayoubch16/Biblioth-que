import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Message d'erreur en français pour le premier problème d'un champ de formulaire. */
export function messageErreurChamp(control: AbstractControl | null): string {
  const e = control?.errors;
  if (!e) return '';
  if (e['required']) return 'Ce champ est obligatoire';
  if (e['email']) return 'Adresse e-mail invalide';
  if (e['minlength']) {
    return `Au moins ${(e['minlength'] as { requiredLength: number }).requiredLength} caractères`;
  }
  if (e['maxlength']) {
    return `Au plus ${(e['maxlength'] as { requiredLength: number }).requiredLength} caractères`;
  }
  if (e['min']) return `Valeur minimale : ${(e['min'] as { min: number }).min}`;
  if (e['max']) return `Valeur maximale : ${(e['max'] as { max: number }).max}`;
  if (e['pattern']) return 'Format invalide';
  if (e['motsDePasseDifferents']) return 'Les mots de passe ne correspondent pas';
  return 'Valeur invalide';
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
