import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { PointColonne } from '../../../shared/charts/column-chart';
import { PlurielPipe } from '../../../shared/pipes/pluriel.pipe';

export interface EmpruntsMoisDialogData {
  /** Les 12 mois, du plus ancien au plus récent. */
  mois: PointColonne[];
  /** Index du mois cliqué dans `mois`. */
  index: number;
}

/**
 * Détail des emprunts par mois : le mois cliqué en gros, son poids dans le total sur
 * 12 mois, sa variation par rapport au mois précédent, puis le tableau des 12 mois.
 */
@Component({
  selector: 'app-emprunts-mois-dialog',
  imports: [
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatDialogClose,
    MatButton,
    MatIcon,
    PlurielPipe,
  ],
  template: `
    <h2 mat-dialog-title>{{ choisi().libelleLong }}</h2>
    <mat-dialog-content>
      <div class="chiffre">
        <span class="chiffre__valeur">{{ choisi().valeur | pluriel: 'emprunt' }}</span>
        <span class="chiffre__unite">commencé{{ choisi().valeur > 1 ? 's' : '' }} ce mois-là</span>
      </div>

      <p class="explication">
        Sur les 12 derniers mois, {{ total() }} {{ total() > 1 ? 'emprunts ont' : 'emprunt a' }} été
        enregistré{{ total() > 1 ? 's' : '' }}, soit une moyenne de {{ moyenne() }} par mois.
        {{ choisi().libelleLong }} représente {{ part() }} % du total.
      </p>

      @if (variation(); as v) {
        <p
          class="variation"
          [class.variation--hausse]="v.ecart > 0"
          [class.variation--baisse]="v.ecart < 0"
        >
          <mat-icon aria-hidden="true">{{
            v.ecart > 0 ? 'trending_up' : v.ecart < 0 ? 'trending_down' : 'trending_flat'
          }}</mat-icon>
          @if (v.ecart === 0) {
            Autant que le mois précédent ({{ v.precedent }}).
          } @else {
            {{ v.ecart > 0 ? '+' : '' }}{{ v.ecart }} par rapport au mois précédent ({{
              v.precedent
            }}).
          }
        </p>
      }

      <table class="tableau">
        <caption class="visually-hidden">
          Emprunts par mois sur 12 mois
        </caption>
        <thead>
          <tr>
            <th scope="col">Mois</th>
            <th scope="col" class="num">Emprunts</th>
            <th scope="col" class="num">Part</th>
          </tr>
        </thead>
        <tbody>
          @for (m of mois(); track m.libelleLong; let i = $index) {
            <tr [class.courant]="i === index()">
              <td>{{ m.libelleLong }}</td>
              <td class="num">{{ m.valeur }}</td>
              <td class="num">{{ pourcentage(m.valeur) }} %</td>
            </tr>
          }
        </tbody>
      </table>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" [mat-dialog-close]="true">Fermer</button>
    </mat-dialog-actions>
  `,
  styles: `
    .chiffre {
      display: flex;
      align-items: baseline;
      gap: var(--bib-space-2);
      margin-bottom: var(--bib-space-3);
    }
    .chiffre__valeur {
      font-family: var(--bib-font-display);
      font-size: var(--bib-text-3xl);
      font-weight: 600;
      color: var(--viz-1);
    }
    .chiffre__unite,
    .explication {
      color: var(--bib-color-text-muted);
    }
    .explication {
      margin: 0 0 var(--bib-space-3);
    }
    .variation {
      display: flex;
      align-items: center;
      gap: var(--bib-space-1);
      margin: 0 0 var(--bib-space-4);
      color: var(--bib-color-text-muted);
    }
    .variation--hausse {
      color: var(--bib-color-success);
    }
    .variation--baisse {
      color: var(--bib-color-danger);
    }
    .tableau {
      width: 100%;
      border-collapse: collapse;
      font-size: var(--bib-text-sm);
    }
    .tableau th,
    .tableau td {
      padding: var(--bib-space-1) var(--bib-space-2);
      border-bottom: 1px solid var(--bib-color-border);
      text-align: left;
    }
    .num {
      text-align: right;
    }
    .courant td {
      font-weight: 600;
      background: var(--bib-color-primary-soft);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmpruntsMoisDialog {
  private readonly data = inject<EmpruntsMoisDialogData>(MAT_DIALOG_DATA);

  protected readonly mois = computed(() => this.data.mois);
  protected readonly index = computed(() => this.data.index);
  protected readonly choisi = computed(() => this.data.mois[this.data.index]);
  protected readonly total = computed(() => this.data.mois.reduce((s, m) => s + m.valeur, 0));
  protected readonly moyenne = computed(
    () => Math.round((this.total() / this.data.mois.length) * 10) / 10,
  );
  protected readonly part = computed(() => this.pourcentage(this.choisi().valeur));

  /** Variation avec le mois précédent ; absente pour le premier mois de la période. */
  protected readonly variation = computed(() => {
    const i = this.data.index;
    if (i === 0) return null;
    const precedent = this.data.mois[i - 1].valeur;
    return { precedent, ecart: this.choisi().valeur - precedent };
  });

  protected pourcentage(valeur: number): number {
    return this.total() > 0 ? Math.round((valeur * 100) / this.total()) : 0;
  }
}
