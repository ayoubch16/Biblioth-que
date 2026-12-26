import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { finalize } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Role, Utilisateur, UtilisateurCree } from '../../../core/models';
import { UtilisateurService } from '../../../core/services/utilisateur.service';
import { messageErreurChamp } from '../../../shared/utils/form-errors';

export interface UtilisateurDialogData {
  utilisateur?: Utilisateur;
}

const MOT_DE_PASSE_MIN = 8;

/** Création (avec mot de passe initial) ou modification d'un compte. */
@Component({
  selector: 'app-utilisateur-dialog',
  imports: [
    ReactiveFormsModule,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatDialogClose,
    MatFormField,
    MatLabel,
    MatError,
    MatHint,
    MatInput,
    MatSelect,
    MatOption,
    MatButton,
  ],
  template: `
    <h2 mat-dialog-title>{{ u ? langue.t('Modifier le compte') : langue.t('Créer un compte') }}</h2>
    <form [formGroup]="form" (ngSubmit)="enregistrer()" novalidate>
      <mat-dialog-content>
        <div class="bib-form-grid">
          <mat-form-field appearance="outline">
            <mat-label>{{ langue.t('Prénom') }}</mat-label>
            <input matInput formControlName="prenom" />
            <mat-error>{{ messageErreurChamp(form.controls.prenom) }}</mat-error>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ langue.t('Prénom (arabe)') }}</mat-label>
            <input matInput formControlName="prenom_ar" dir="rtl" />
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ langue.t('Nom') }}</mat-label>
            <input matInput formControlName="nom" />
            <mat-error>{{ messageErreurChamp(form.controls.nom) }}</mat-error>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ langue.t('Nom (arabe)') }}</mat-label>
            <input matInput formControlName="nom_ar" dir="rtl" />
          </mat-form-field>
          <mat-form-field appearance="outline" class="bib-form-grid__full">
            <mat-label>{{ langue.t('Adresse e-mail') }}</mat-label>
            <input matInput type="email" formControlName="email" />
            <mat-error>{{ messageErreurChamp(form.controls.email) }}</mat-error>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ langue.t('Téléphone') }}</mat-label>
            <input matInput type="tel" formControlName="telephone" />
            <mat-error>{{ messageErreurChamp(form.controls.telephone) }}</mat-error>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>{{ langue.t('Rôle') }}</mat-label>
            <mat-select formControlName="role">
              <mat-option value="adherent">{{ langue.t('Adhérent') }}</mat-option>
              <mat-option value="admin">{{ langue.t('Administrateur') }}</mat-option>
            </mat-select>
          </mat-form-field>
          @if (!u && !motDePasseGenere) {
            <mat-form-field appearance="outline" class="bib-form-grid__full">
              <mat-label>{{ langue.t('Mot de passe initial') }}</mat-label>
              <input matInput type="text" formControlName="mot_de_passe" autocomplete="off" />
              <mat-hint>À communiquer à l’utilisateur ({{ min }} caractères minimum)</mat-hint>
              <mat-error>{{ messageErreurChamp(form.controls.mot_de_passe) }}</mat-error>
            </mat-form-field>
          }
        </div>
        @if (!u && motDePasseGenere) {
          <p class="bib-muted">
            {{ langue.t('Un mot de passe temporaire sera généré et affiché après la création. L’utilisateur devra le changer à sa première connexion.') }}
          </p>
        }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>{{ langue.t('Annuler') }}</button>
        <button mat-flat-button type="submit" [disabled]="enregistrement()">
          {{ enregistrement() ? langue.t('Enregistrement…') : u ? langue.t('Enregistrer') : langue.t('Créer') }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UtilisateurDialog {
  protected readonly langue = inject(LangueService);
  private readonly service = inject(UtilisateurService);
  private readonly ref = inject<MatDialogRef<UtilisateurDialog, UtilisateurCree>>(MatDialogRef);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly u = inject<UtilisateurDialogData>(MAT_DIALOG_DATA).utilisateur;
  /** Vrai backend : il génère le mot de passe initial et ne permet pas de changer l'e-mail. */
  protected readonly motDePasseGenere = !environment.useMock;

  protected readonly form = inject(NonNullableFormBuilder).group({
    prenom: [this.u?.prenom ?? '', [Validators.required, Validators.maxLength(80)]],
    prenom_ar: [this.u?.prenom_ar ?? '', [Validators.maxLength(80)]],
    nom: [this.u?.nom ?? '', [Validators.required, Validators.maxLength(80)]],
    nom_ar: [this.u?.nom_ar ?? '', [Validators.maxLength(80)]],
    email: [
      { value: this.u?.email ?? '', disabled: !!this.u && !environment.useMock },
      [Validators.required, Validators.email],
    ],
    telephone: [this.u?.telephone ?? '', Validators.pattern(/^\+?[\d\s.-]{8,20}$/)],
    role: [this.u?.role ?? ('adherent' as Role), Validators.required],
    // Obligatoire uniquement à la création
    mot_de_passe: [
      '',
      this.u || !environment.useMock
        ? []
        : [Validators.required, Validators.minLength(MOT_DE_PASSE_MIN)],
    ],
  });

  protected readonly enregistrement = signal(false);
  protected readonly min = MOT_DE_PASSE_MIN;
  protected readonly messageErreurChamp = messageErreurChamp;

  protected enregistrer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const commun = {
      prenom: v.prenom.trim(),
      prenom_ar: v.prenom_ar.trim() || null,
      nom: v.nom.trim(),
      nom_ar: v.nom_ar.trim() || null,
      email: v.email.trim().toLowerCase(),
      telephone: v.telephone.trim() || null,
      role: v.role,
      photo_profil: this.u?.photo_profil ?? null,
    };
    const requete = this.u
      ? this.service.update(this.u.id_utilisateur, commun)
      : this.service.create({ ...commun, mot_de_passe: v.mot_de_passe });

    this.enregistrement.set(true);
    requete
      .pipe(
        finalize(() => this.enregistrement.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (u) => this.ref.close(u),
        error: () => undefined, // 409 e-mail déjà utilisé : snackbar globale
      });
  }
}
