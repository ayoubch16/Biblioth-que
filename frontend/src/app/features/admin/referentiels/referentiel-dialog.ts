import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { messageErreurChamp } from '../../../shared/utils/form-errors';
import { ChampReferentiel, ValeursReferentiel } from './referentiel.config';

export interface ReferentielDialogData {
  titre: string;
  champs: readonly ChampReferentiel[];
  valeurs: ValeursReferentiel;
}

/** Formulaire générique (champs texte) : renvoie les valeurs saisies à la fermeture. */
@Component({
  selector: 'app-referentiel-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatDialogClose,
    MatFormField,
    MatLabel,
    MatError,
    MatInput,
    MatButton,
  ],
  template: `
    <h2 mat-dialog-title>{{ data.titre }}</h2>
    <form [formGroup]="form" (ngSubmit)="valider()" novalidate>
      <mat-dialog-content class="champs">
        @for (c of data.champs; track c.cle; let premier = $first) {
          <mat-form-field appearance="outline">
            <mat-label>{{ c.libelle }}</mat-label>
            <input
              matInput
              [formControlName]="c.cle"
              [attr.dir]="c.cle.endsWith('_ar') ? 'rtl' : null"
              [attr.cdkFocusInitial]="premier ? '' : null"
            />
            <mat-error>{{ messageErreurChamp(form.get(c.cle)) }}</mat-error>
          </mat-form-field>
        }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>{{ langue.t('Annuler') }}</button>
        <button mat-flat-button type="submit">{{ langue.t('Enregistrer') }}</button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .champs {
      display: grid;
      gap: var(--bib-space-1);
      min-width: min(380px, 70vw);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReferentielDialog {
  protected readonly langue = inject(LangueService);
  protected readonly data = inject<ReferentielDialogData>(MAT_DIALOG_DATA);
  private readonly ref = inject<MatDialogRef<ReferentielDialog, ValeursReferentiel>>(MatDialogRef);

  protected readonly form = new FormGroup(
    Object.fromEntries(
      this.data.champs.map((c) => [
        c.cle,
        new FormControl(this.data.valeurs[c.cle] ?? '', {
          nonNullable: true,
          validators: [...(c.requis ? [Validators.required] : []), Validators.maxLength(150)],
        }),
      ]),
    ),
  );
  protected readonly messageErreurChamp = messageErreurChamp;

  protected valider(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.ref.close(this.form.getRawValue());
  }
}
