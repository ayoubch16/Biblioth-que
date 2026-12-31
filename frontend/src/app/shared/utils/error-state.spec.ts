import { FormControl, FormGroupDirective, Validators } from '@angular/forms';
import { ErreurApresEnvoi } from './error-state';

describe('ErreurApresEnvoi', () => {
  const matcher = new ErreurApresEnvoi();
  const formulaire = (submitted: boolean) => ({ submitted }) as FormGroupDirective;

  it('pas d’erreur affichée pour un contrôle absent ou valide', () => {
    expect(matcher.isErrorState(null, null)).toBe(false);
    expect(matcher.isErrorState(new FormControl('ok', Validators.required), formulaire(true))).toBe(
      false,
    );
  });

  it('dans un formulaire : erreur seulement après la soumission', () => {
    const c = new FormControl('', Validators.required);
    c.markAsTouched();
    expect(matcher.isErrorState(c, formulaire(false))).toBe(false);
    expect(matcher.isErrorState(c, formulaire(true))).toBe(true);
  });

  it('champ isolé : erreur seulement quand il est « dirty »', () => {
    const c = new FormControl('', Validators.required);
    c.markAsTouched();
    expect(matcher.isErrorState(c, null)).toBe(false);
    c.markAsDirty();
    expect(matcher.isErrorState(c, null)).toBe(true);
  });
});
