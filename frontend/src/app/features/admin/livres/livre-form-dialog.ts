import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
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
import { MatError, MatFormField, MatHint, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { finalize, startWith } from 'rxjs';
import { Livre, LivreCreate } from '../../../core/models';
import { LivreService } from '../../../core/services/livre.service';
import {
  AuteurService,
  CategorieService,
  EditeurService,
} from '../../../core/services/referentiels.service';
import { messageErreurChamp } from '../../../shared/utils/form-errors';
import { DEVISE_SYMBOLE } from '../../../core/config/app.constants';

export interface LivreFormData {
  livre?: Livre;
}

const ANNEE_MAX = new Date().getFullYear() + 1;

/** Création / modification d'un livre (choix multiple des auteurs). Se ferme avec le livre enregistré. */
@Component({
  selector: 'app-livre-form-dialog',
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
    MatSuffix,
    MatInput,
    MatSelect,
    MatOption,
    MatSlideToggle,
    MatButton,
  ],
  templateUrl: './livre-form-dialog.html',
  styles: `
    .vente {
      margin: var(--bib-space-1) 0 var(--bib-space-5);
    }
    .suffixe {
      padding-right: var(--bib-space-3);
      color: var(--bib-color-text-muted);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LivreFormDialog {
  private readonly livres = inject(LivreService);
  private readonly ref = inject<MatDialogRef<LivreFormDialog, Livre>>(MatDialogRef);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly data = inject<LivreFormData>(MAT_DIALOG_DATA);

  protected readonly auteurs = toSignal(inject(AuteurService).all$, { initialValue: [] });
  protected readonly categories = toSignal(inject(CategorieService).all$, { initialValue: [] });
  protected readonly editeurs = toSignal(inject(EditeurService).all$, { initialValue: [] });

  private readonly l = this.data.livre;
  protected readonly form = inject(NonNullableFormBuilder).group({
    titre: [this.l?.titre ?? '', [Validators.required, Validators.maxLength(255)]],
    isbn: [this.l?.isbn ?? '', [Validators.required, Validators.pattern(/^[\d\s-]{10,17}X?$/)]],
    auteurs: [this.l?.auteurs.map((a) => a.id_auteur) ?? [], Validators.required],
    id_categorie: [this.l?.id_categorie ?? (null as number | null)],
    id_editeur: [this.l?.id_editeur ?? (null as number | null)],
    annee_publication: [
      this.l?.annee_publication ?? (null as number | null),
      [Validators.min(0), Validators.max(ANNEE_MAX)],
    ],
    description: [this.l?.description ?? ''],
    en_vente: [this.l ? this.l.prix_vente !== null : false],
    prix_vente: [this.l?.prix_vente ?? (null as number | null), Validators.min(0)],
    stock_vente: [this.l?.stock_vente ?? 0, [Validators.min(0)]],
  });

  protected readonly enregistrement = signal(false);
  protected readonly enVente = toSignal(
    this.form.controls.en_vente.valueChanges.pipe(startWith(this.form.controls.en_vente.value)),
    { requireSync: true },
  );
  protected readonly messageErreurChamp = messageErreurChamp;
  protected readonly devise = DEVISE_SYMBOLE;

  constructor() {
    // Le prix devient obligatoire quand le livre est mis en vente.
    this.form.controls.en_vente.valueChanges.pipe(takeUntilDestroyed()).subscribe((vente) => {
      const prix = this.form.controls.prix_vente;
      prix.setValidators(vente ? [Validators.required, Validators.min(0)] : [Validators.min(0)]);
      prix.updateValueAndValidity();
    });
    this.form.controls.en_vente.updateValueAndValidity({ emitEvent: true });
  }

  protected enregistrer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body: LivreCreate = {
      titre: v.titre.trim(),
      isbn: v.isbn.replace(/[\s-]/g, ''),
      auteurs: v.auteurs,
      id_categorie: v.id_categorie,
      id_editeur: v.id_editeur,
      annee_publication: v.annee_publication,
      description: v.description.trim() || null,
      prix_vente: v.en_vente ? v.prix_vente : null,
      stock_vente: v.en_vente ? v.stock_vente : 0,
    };
    const requete = this.l ? this.livres.update(this.l.id_livre, body) : this.livres.create(body);
    this.enregistrement.set(true);
    requete
      .pipe(
        finalize(() => this.enregistrement.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (livre) => this.ref.close(livre),
        error: () => undefined, // ex. 409 ISBN déjà utilisé : snackbar globale, le dialog reste ouvert
      });
  }
}
