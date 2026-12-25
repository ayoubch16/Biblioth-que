import { traduire } from '../../core/i18n/langue.service';
import { LangueService } from '../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';

export interface Segment {
  libelle: string;
  valeur: number;
  /** Clé stable du segment (ex. le statut), pour le retrouver côté parent. */
  cle?: string;
}

/** Part minimale (en %) pour imprimer la part dans le bloc sans la rogner. */
const PART_MIN_ETIQUETTE = 9;
/** Nombre de couleurs catégorielles validées (--viz-1 … --viz-4). */
const NB_COULEURS = 4;

/**
 * Barre segmentée « haute » (skill dataviz) : un total réparti en ≤ 4 parts.
 * 28 px, blocs à coins 4 px séparés par un espace de 2 px, part imprimée dans
 * le bloc seulement si elle tient, légende des noms dans l'ordre des blocs.
 * Les couleurs suivent l'ordre fixe des segments (jamais leur rang).
 */
@Component({
  selector: 'app-segmented-bar',
  template: `
    <div class="barre" role="img" [attr.aria-label]="description()">
      @for (s of parts(); track s.libelle; let i = $index) {
        @if (s.valeur > 0) {
          <button
            type="button"
            class="bloc"
            (click)="choisi.emit(i)"
            [attr.aria-label]="s.libelle + ' : ' + s.valeur + ' ' + unite() + traduire(', voir le détail')"
            [style.flex-grow]="s.valeur"
            [style.background]="s.couleur"
            [style.color]="s.encre"
            [attr.title]="s.libelle + ' : ' + s.valeur + ' (' + s.part + ' %)'"
          >
            @if (s.part >= partMin) {
              {{ s.part }} %
            }
          </button>
        }
      }
    </div>
    <ul class="legende">
      @for (s of parts(); track s.libelle) {
        <li>
          <span class="pastille" [style.background]="s.couleur"></span>
          <span class="legende__nom">{{ s.libelle }}</span>
          <span class="legende__val">{{ s.valeur }}</span>
        </li>
      }
    </ul>
  `,
  styles: `
    .barre {
      display: flex;
      gap: 2px;
      height: 28px;
    }
    .bloc {
      display: flex;
      align-items: center;
      min-width: 0;
      padding-inline: 8px;
      border: 0;
      font-family: inherit;
      cursor: pointer;
      transition: filter var(--bib-duration-fast) var(--bib-ease);
      border-radius: 4px;
      font-size: var(--bib-text-xs);
      font-weight: var(--bib-weight-semibold);
      white-space: nowrap;
      /* pas d'overflow: hidden : une étiquette qui ne tient pas n'est pas imprimée */
    }
    .bloc:hover {
      filter: brightness(1.12);
    }
    .bloc:focus-visible {
      outline: 2px solid var(--bib-color-focus);
      outline-offset: 2px;
    }
    .legende {
      display: flex;
      flex-wrap: wrap;
      gap: var(--bib-space-2) var(--bib-space-5);
      margin: var(--bib-space-4) 0 0;
      padding: 0;
      list-style: none;
      font-size: var(--bib-text-sm);
    }
    .legende li {
      display: flex;
      align-items: center;
      gap: var(--bib-space-2);
    }
    .pastille {
      width: 10px;
      height: 10px;
      border-radius: 2px;
    }
    .legende__nom {
      color: var(--bib-color-text-muted);
    }
    .legende__val {
      font-weight: var(--bib-weight-semibold);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SegmentedBar {
  protected readonly traduire = traduire;
  protected readonly langue = inject(LangueService);
  readonly segments = input.required<readonly Segment[]>();
  readonly unite = input('');
  /** Émis avec l'index du segment cliqué (dans l'ordre de `segments`). */
  readonly choisi = output<number>();

  protected readonly partMin = PART_MIN_ETIQUETTE;

  protected readonly parts = computed(() => {
    const total = this.segments().reduce((s, x) => s + x.valeur, 0) || 1;
    return this.segments().map((s, i) => ({
      ...s,
      part: Math.round((s.valeur / total) * 100),
      couleur: `var(--viz-${(i % NB_COULEURS) + 1})`,
      encre: `var(--viz-on-${(i % NB_COULEURS) + 1})`,
    }));
  });

  /** Nom accessible : toutes les parts avec leur valeur. */
  protected readonly description = computed(() =>
    this.parts()
      .map((p) => `${p.libelle} : ${p.valeur} ${this.unite()} (${p.part} %)`)
      .join(', '),
  );
}
