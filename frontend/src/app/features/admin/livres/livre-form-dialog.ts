import { LangueService } from '../../../core/i18n/langue.service';
import { NomCompletPipe } from '../../../shared/pipes/nom-complet.pipe';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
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
import {
  DescriptionLivreService,
  SuggestionLivre,
} from '../../../core/ia/description-livre.service';
import { IaErreur } from '../../../core/ia/ia.model';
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
  imports: [NomCompletPipe, 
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
    MatIcon,
    MatProgressSpinner,
  ],
  templateUrl: './livre-form-dialog.html',
  styles: `
    .vente {
      margin: var(--bib-space-1) 0 var(--bib-space-5);
    }
    .ia {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--bib-space-2);
      margin: calc(-1 * var(--bib-space-2)) 0 var(--bib-space-3);
    }
    .ia__note {
      flex-basis: 100%;
      margin: 0;
      color: var(--bib-color-text-muted);
      font-size: var(--bib-text-sm);
    }
    .ia__note--alerte {
      color: var(--bib-color-warning);
    }
    .ia__note--erreur {
      color: var(--bib-color-danger);
    }
    .suffixe {
      padding-right: var(--bib-space-3);
      color: var(--bib-color-text-muted);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LivreFormDialog {
  protected readonly langue = inject(LangueService);
  private readonly livres = inject(LivreService);
  private readonly descriptionIa = inject(DescriptionLivreService);
  private readonly ref = inject<MatDialogRef<LivreFormDialog, Livre>>(MatDialogRef);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly data = inject<LivreFormData>(MAT_DIALOG_DATA);

  protected readonly auteurs = toSignal(inject(AuteurService).all$, { initialValue: [] });
  protected readonly categories = toSignal(inject(CategorieService).all$, { initialValue: [] });
  protected readonly editeurs = toSignal(inject(EditeurService).all$, { initialValue: [] });

  private readonly l = this.data.livre;
  protected readonly form = inject(NonNullableFormBuilder).group({
    titre: [this.l?.titre ?? '', [Validators.required, Validators.maxLength(255)]],
    titre_ar: [this.l?.titre_ar ?? '', [Validators.maxLength(255)]],
    isbn: [this.l?.isbn ?? '', [Validators.required, Validators.pattern(/^[\d\s-]{10,17}X?$/)]],
    auteurs: [this.l?.auteurs.map((a) => a.id_auteur) ?? [], Validators.required],
    id_categorie: [this.l?.id_categorie ?? (null as number | null)],
    id_editeur: [this.l?.id_editeur ?? (null as number | null)],
    annee_publication: [
      this.l?.annee_publication ?? (null as number | null),
      [Validators.min(0), Validators.max(ANNEE_MAX)],
    ],
    description: [this.l?.description ?? ''],
    description_ar: [this.l?.description_ar ?? ''],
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

  /** Génération de la description par l'IA (Gemini). */
  protected readonly generation = signal(false);
  protected readonly suggestion = signal<SuggestionLivre | null>(null);
  protected readonly erreurIa = signal<string | null>(null);
  /** Texte remplacé par la dernière génération, pour pouvoir l'annuler. */
  protected readonly descriptionPrecedente = signal<string | null>(null);

  constructor() {
    // Le prix devient obligatoire quand le livre est mis en vente.
    this.form.controls.en_vente.valueChanges.pipe(takeUntilDestroyed()).subscribe((vente) => {
      const prix = this.form.controls.prix_vente;
      prix.setValidators(vente ? [Validators.required, Validators.min(0)] : [Validators.min(0)]);
      prix.updateValueAndValidity();
    });
    this.form.controls.en_vente.updateValueAndValidity({ emitEvent: true });
  }

  /**
   * Propose une description (et une catégorie si aucune n'est choisie) à partir
   * du titre et des auteurs. L'administrateur relit avant d'enregistrer.
   */
  protected async genererDescription(): Promise<void> {
    const { titre, auteurs } = this.form.controls;
    if (titre.invalid || auteurs.invalid) {
      titre.markAsTouched();
      auteurs.markAsTouched();
      this.erreurIa.set('Renseignez d’abord le titre et au moins un auteur.');
      return;
    }
    const v = this.form.getRawValue();
    const nomsAuteurs = this.auteurs()
      .filter((a) => v.auteurs.includes(a.id_auteur))
      .map((a) => `${a.prenom} ${a.nom}`.trim());
    const editeur = this.editeurs().find((e) => e.id_editeur === v.id_editeur)?.nom ?? null;

    this.generation.set(true);
    this.erreurIa.set(null);
    this.suggestion.set(null);
    try {
      const s = await this.descriptionIa.generer({
        titre: v.titre.trim(),
        auteurs: nomsAuteurs,
        isbn: v.isbn.replace(/[\s-]/g, '') || undefined,
        editeur,
        annee: v.annee_publication,
        categories: this.categories().map((c) => c.nom),
      });
      this.descriptionPrecedente.set(v.description);
      this.form.controls.description.setValue(s.description);
      this.form.controls.description.markAsDirty();
      // La catégorie choisie par l'administrateur n'est jamais écrasée.
      const categorie = this.categories().find((c) => c.nom === s.categorie);
      if (categorie && v.id_categorie === null) {
        this.form.controls.id_categorie.setValue(categorie.id_categorie);
      }
      this.suggestion.set(s);
    } catch (err) {
      this.erreurIa.set(err instanceof IaErreur ? err.message : 'Erreur inattendue de l’IA.');
    } finally {
      this.generation.set(false);
    }
  }

  /** Remet la description d'avant la génération. */
  protected annulerGeneration(): void {
    const precedente = this.descriptionPrecedente();
    if (precedente === null) return;
    this.form.controls.description.setValue(precedente);
    this.descriptionPrecedente.set(null);
    this.suggestion.set(null);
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
      titre_ar: v.titre_ar.trim() || null,
      description: v.description.trim() || null,
      description_ar: v.description_ar.trim() || null,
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
