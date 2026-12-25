import { LangueService } from '../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface BarreClassee {
  libelle: string;
  valeur: number;
  /** Lien optionnel (ex. fiche du livre). */
  lien?: readonly (string | number)[];
}

/**
 * Barres horizontales classées (skill dataviz, « part-to-whole / ranking ») :
 * une seule teinte, la plus grande en premier, barre ≤ 24 px arrondie côté donnée,
 * valeur unique en bout de barre. Chaque valeur est visible : pas d'info-bulle nécessaire.
 */
@Component({
  selector: 'app-ranked-bars',
  imports: [RouterLink],
  template: `
    <ol class="liste" [attr.aria-label]="libelle()">
      @for (b of tries(); track b.libelle) {
        <li class="ligne">
          @if (b.lien) {
            <a class="nom" [routerLink]="b.lien">{{ b.libelle }}</a>
          } @else {
            <span class="nom">{{ b.libelle }}</span>
          }
          <div class="piste">
            <span class="barre" [style.width.%]="(b.valeur / max()) * 100"></span>
            <span class="valeur"
              >{{ b.valeur }}<span class="visually-hidden"> {{ unite() }}</span></span
            >
          </div>
        </li>
      }
    </ol>
  `,
  styles: `
    .liste {
      display: grid;
      gap: var(--bib-space-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .ligne {
      display: grid;
      gap: var(--bib-space-1);
    }
    .nom {
      overflow: hidden;
      color: var(--bib-color-text);
      font-size: var(--bib-text-sm);
      text-decoration: none;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    a.nom:hover {
      color: var(--bib-color-primary);
    }
    .piste {
      display: flex;
      align-items: center;
      gap: var(--bib-space-2);
    }
    .barre {
      height: 14px;
      min-width: 4px;
      border-radius: 0 4px 4px 0;
      background: var(--viz-1);
    }
    .valeur {
      font-size: var(--bib-text-sm);
      font-weight: var(--bib-weight-semibold);
      font-variant-numeric: tabular-nums;
    }
    @media (min-width: 600px) {
      .ligne {
        grid-template-columns: minmax(0, 42%) 1fr;
        align-items: center;
        gap: var(--bib-space-4);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RankedBars {
  protected readonly langue = inject(LangueService);
  readonly barres = input.required<readonly BarreClassee[]>();
  readonly libelle = input('Classement');
  readonly unite = input('');

  protected readonly tries = computed(() => [...this.barres()].sort((a, b) => b.valeur - a.valeur));
  protected readonly max = computed(() => Math.max(1, ...this.barres().map((b) => b.valeur)));
}
