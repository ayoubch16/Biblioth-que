import { AbstractControl, FormGroupDirective, NgForm } from '@angular/forms';
import { ErrorStateMatcher } from '@angular/material/core';

/**
 * Erreurs affichées seulement après une tentative d'envoi, pas au simple
 * passage dans le champ. Utile aux formulaires de comptoir enchaînés où le
 * focus revient sur un champ vide après chaque opération.
 * - dans un [formGroup] : après la soumission ;
 * - champ isolé ([formControl]) : quand le champ est « dirty » (modifié ou
 *   marqué par markAsDirty() lors de l'envoi).
 */
export class ErreurApresEnvoi implements ErrorStateMatcher {
  isErrorState(control: AbstractControl | null, form: FormGroupDirective | NgForm | null): boolean {
    return !!control?.invalid && (form ? form.submitted : control.dirty);
  }
}
