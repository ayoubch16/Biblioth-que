import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { LangueService } from '../../../core/i18n/langue.service';
import { MatButton } from '@angular/material/button';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { Auteur, Categorie } from '../../../core/models';
import { couleurCategorie } from '../../../shared/utils/categorie';

/** Valeurs des filtres du catalogue (null = non filtré). */
export interface FiltresCatalogue {
  categorie: number | null;
  auteur: number | null;
  disponible: boolean;
  en_vente: boolean;
}

/** Panneau de filtres (composant de présentation : émet les changements). */
@Component({
  selector: 'app-catalogue-filters',
  imports: [MatFormField, MatLabel, MatSelect, MatOption, MatSlideToggle, MatButton, MatIcon],
  template: `
    <fieldset class="groupe">
      <legend class="groupe__titre">{{ langue.t('Catégorie') }}</legend>
      <div class="categories" role="radiogroup" [attr.aria-label]="langue.t('Catégorie')">
        <button
          type="button"
          class="cat"
          role="radio"
          [attr.aria-checked]="valeurs().categorie === null"
          (click)="changement.emit({ categorie: null })"
        >
          <span class="cat__pastille cat__pastille--toutes"></span>{{ langue.t('Toutes') }}
        </button>
        @for (c of categories(); track c.id_categorie) {
          <button
            type="button"
            class="cat"
            role="radio"
            [attr.aria-checked]="valeurs().categorie === c.id_categorie"
            (click)="changement.emit({ categorie: c.id_categorie })"
          >
            <span class="cat__pastille" [style.background]="couleur(c.id_categorie)"></span>
            {{ langue.nom(c.nom, c.nom_ar || langue.t(c.nom)) }}
          </button>
        }
      </div>
    </fieldset>

    <mat-form-field appearance="outline" class="auteur" subscriptSizing="dynamic">
      <mat-label>{{ langue.t('Auteur') }}</mat-label>
      <mat-select
        [value]="valeurs().auteur"
        (selectionChange)="changement.emit({ auteur: $event.value })"
      >
        <mat-option [value]="null">{{ langue.t('Tous les auteurs') }}</mat-option>
        @for (a of auteurs(); track a.id_auteur) {
          <mat-option [value]="a.id_auteur">{{ langue.nom(a.prenom, a.prenom_ar) }} {{ langue.nom(a.nom, a.nom_ar) }}</mat-option>
        }
      </mat-select>
    </mat-form-field>

    <div class="toggles">
      @if (filtreDisponibilite()) {
        <mat-slide-toggle
          [checked]="valeurs().disponible"
          (change)="changement.emit({ disponible: $event.checked })"
          >{{ langue.t('Disponible maintenant') }}</mat-slide-toggle
        >
      }
      <mat-slide-toggle
        [checked]="valeurs().en_vente"
        (change)="changement.emit({ en_vente: $event.checked })"
        >{{ langue.t('En vente') }}</mat-slide-toggle
      >
    </div>

    @if (actifs()) {
      <button mat-button type="button" class="reset" (click)="reinitialiser.emit()">
        <mat-icon>restart_alt</mat-icon>
        Réinitialiser les filtres
      </button>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--bib-space-6);
      align-content: start;
    }
    .groupe {
      margin: 0;
      padding: 0;
      border: 0;
    }
    .groupe__titre {
      margin-bottom: var(--bib-space-2);
      font-size: var(--bib-text-xs);
      font-weight: var(--bib-weight-semibold);
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--bib-color-text-subtle);
    }
    .categories {
      display: grid;
      gap: 2px;
    }
    .cat {
      display: flex;
      align-items: center;
      gap: var(--bib-space-3);
      padding: var(--bib-space-2) var(--bib-space-3);
      border: 0;
      border-radius: var(--bib-radius-md);
      background: none;
      color: var(--bib-color-text-muted);
      font: inherit;
      font-size: var(--bib-text-sm);
      text-align: left;
      cursor: pointer;
    }
    .cat:hover {
      background: var(--bib-color-neutral-soft);
      color: var(--bib-color-text);
    }
    .cat[aria-checked='true'] {
      background: var(--bib-color-primary-soft);
      color: var(--bib-color-primary);
      font-weight: var(--bib-weight-semibold);
    }
    .cat__pastille {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      flex: none;
    }
    .cat__pastille--toutes {
      background: conic-gradient(
        var(--bib-cat-1),
        var(--bib-cat-2),
        var(--bib-cat-3),
        var(--bib-cat-4),
        var(--bib-cat-5),
        var(--bib-cat-6),
        var(--bib-cat-1)
      );
    }
    .auteur {
      width: 100%;
    }
    .toggles {
      display: grid;
      gap: var(--bib-space-4);
    }
    .reset {
      justify-self: start;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogueFilters {
  protected readonly langue = inject(LangueService);
  readonly categories = input<readonly Categorie[]>([]);
  readonly auteurs = input<readonly Auteur[]>([]);
  readonly valeurs = input.required<FiltresCatalogue>();
  /** Au moins un filtre actif (affiche le bouton de réinitialisation). */
  readonly actifs = input(false);
  /** false quand la disponibilité est inconnue (visiteur sur le vrai backend). */
  readonly filtreDisponibilite = input(true);

  readonly changement = output<Partial<FiltresCatalogue>>();
  readonly reinitialiser = output();

  protected readonly couleur = couleurCategorie;
}
