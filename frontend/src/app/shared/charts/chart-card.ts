import { LangueService } from '../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';

/**
 * Conteneur d'un graphique (<figure>) : titre, sous-titre et bascule
 * « graphique / tableau ». Le tableau est l'équivalent accessible du graphique
 * (skill dataviz : chaque graphique a sa vue tableau).
 *
 * Usage : <app-chart-card titre="…"><div graphique>…</div><table tableau>…</table></app-chart-card>
 */
@Component({
  selector: 'app-chart-card',
  imports: [MatIconButton, MatIcon, MatTooltip],
  template: `
    <figure class="carte" [attr.aria-labelledby]="idTitre">
      <header class="entete">
        <div>
          <h2 class="titre" [id]="idTitre">{{ titre() }}</h2>
          @if (sousTitre()) {
            <p class="sous-titre">{{ sousTitre() }}</p>
          }
        </div>
        <button
          mat-icon-button
          type="button"
          [matTooltip]="vueTableau() ? 'Afficher le graphique' : 'Afficher le tableau'"
          [attr.aria-label]="
            vueTableau() ? 'Afficher le graphique' : 'Afficher le tableau des données'
          "
          [attr.aria-pressed]="vueTableau()"
          (click)="vueTableau.set(!vueTableau())"
        >
          <mat-icon>{{ vueTableau() ? 'bar_chart' : 'table_rows' }}</mat-icon>
        </button>
      </header>
      <div class="corps" [hidden]="vueTableau()"><ng-content select="[graphique]" /></div>
      <div class="corps tableau" [hidden]="!vueTableau()"><ng-content select="[tableau]" /></div>
    </figure>
  `,
  styles: `
    :host {
      display: block;
    }
    .carte {
      height: 100%;
      margin: 0;
      padding: var(--bib-space-5) var(--bib-space-6) var(--bib-space-6);
      border: 1px solid var(--bib-color-border);
      border-radius: var(--bib-radius-lg);
      background: var(--bib-color-surface);
    }
    .entete {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--bib-space-3);
      margin-bottom: var(--bib-space-5);
    }
    .titre {
      margin: 0;
      font-family: var(--bib-font-body);
      font-size: var(--bib-text-md);
      font-weight: var(--bib-weight-semibold);
    }
    .sous-titre {
      margin: 2px 0 0;
      font-size: var(--bib-text-sm);
      color: var(--bib-color-text-muted);
    }
    .tableau ::ng-deep table {
      width: 100%;
      border-collapse: collapse;
      font-size: var(--bib-text-sm);
      font-variant-numeric: tabular-nums;
    }
    .tableau ::ng-deep th,
    .tableau ::ng-deep td {
      padding: var(--bib-space-2) var(--bib-space-3);
      border-bottom: 1px solid var(--bib-color-border);
      text-align: left;
    }
    .tableau ::ng-deep th {
      color: var(--bib-color-text-muted);
      font-weight: var(--bib-weight-semibold);
    }
    .tableau ::ng-deep .num {
      text-align: right;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChartCard {
  protected readonly langue = inject(LangueService);
  private static compteur = 0;
  readonly titre = input.required<string>();
  readonly sousTitre = input('');
  protected readonly vueTableau = signal(false);
  protected readonly idTitre = `chart-titre-${++ChartCard.compteur}`;
}
