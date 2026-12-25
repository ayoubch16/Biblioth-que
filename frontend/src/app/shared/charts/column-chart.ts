import { LangueService } from '../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';

export interface PointColonne {
  /** Libellé court sous la colonne (ex. « déc. »). */
  libelle: string;
  /** Libellé complet pour l'info-bulle et l'accessibilité (ex. « décembre 2026 »). */
  libelleLong: string;
  valeur: number;
}

/** Graduations « rondes » de 0 à un maximum propre (au moins `n` intervalles). */
export function graduations(max: number, n = 4): number[] {
  if (max <= 0) return [0, 1];
  const brut = max / n;
  const puissance = 10 ** Math.floor(Math.log10(brut));
  const pas = [1, 2, 5, 10].map((m) => m * puissance).find((p) => p >= brut) ?? brut;
  const pasEntier = Math.max(1, pas);
  const haut = Math.ceil(max / pasEntier) * pasEntier;
  return Array.from({ length: haut / pasEntier + 1 }, (_, i) => i * pasEntier);
}

/**
 * Histogramme d'une seule série (skill dataviz) :
 * colonnes ≤ 24 px, extrémité arrondie 4 px et base carrée, quadrillage en filet 1 px,
 * pas de légende (une seule série : le titre la nomme), valeur affichée seulement
 * sur la dernière colonne, info-bulle au survol ET au focus clavier.
 */
@Component({
  selector: 'app-column-chart',
  template: `
    <div class="chart" [style.--hauteur.px]="hauteur()">
      <div class="plot">
        <!-- Quadrillage + graduations -->
        @for (g of ticks(); track g) {
          <div class="grille" [class.base]="g === 0" [style.bottom.%]="(g / maxEchelle()) * 100">
            <span class="grille__val">{{ g }}</span>
          </div>
        }

        <!-- Colonnes -->
        <div class="colonnes" role="list" [attr.aria-label]="libelle()">
          @for (p of points(); track p.libelle; let i = $index; let last = $last) {
            <div class="slot" role="listitem">
              <button
                type="button"
                class="cible"
                [attr.aria-label]="p.libelleLong + ' : ' + p.valeur + ' ' + unite()"
                (click)="choisi.emit(i)"
                (pointerenter)="actif.set(i)"
                (pointerleave)="actif.set(null)"
                (focus)="actif.set(i)"
                (blur)="actif.set(null)"
              >
                @if (p.valeur > 0) {
                  <span
                    class="barre"
                    [class.is-actif]="actif() === i"
                    [style.height.%]="(p.valeur / maxEchelle()) * 100"
                  ></span>
                }
                @if (last) {
                  <span class="etiquette" [style.bottom.%]="(p.valeur / maxEchelle()) * 100">{{
                    p.valeur
                  }}</span>
                }
              </button>
              @if (actif() === i) {
                <div
                  class="infobulle"
                  role="tooltip"
                  [style.bottom.%]="(p.valeur / maxEchelle()) * 100"
                >
                  <strong>{{ p.valeur }}</strong>
                  <span>{{ p.libelleLong }}</span>
                </div>
              }
            </div>
          }
        </div>
      </div>

      <!-- Axe des X -->
      <div class="axe-x" aria-hidden="true">
        @for (p of points(); track p.libelle) {
          <span>{{ p.libelle }}</span>
        }
      </div>
    </div>
  `,
  styleUrl: './column-chart.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ColumnChart {
  protected readonly langue = inject(LangueService);
  readonly points = input.required<readonly PointColonne[]>();
  /** Nom accessible du graphique. */
  readonly libelle = input('Histogramme');
  readonly unite = input('');
  readonly hauteur = input(200);
  /** Émis avec l'index de la colonne cliquée (si le graphique est interactif). */
  readonly choisi = output<number>();

  protected readonly actif = signal<number | null>(null);
  protected readonly ticks = computed(() =>
    graduations(Math.max(...this.points().map((p) => p.valeur), 0)),
  );
  protected readonly maxEchelle = computed(() => this.ticks()[this.ticks().length - 1] || 1);
}
