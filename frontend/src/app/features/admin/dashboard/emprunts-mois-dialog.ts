import { LangueService } from '../../../core/i18n/langue.service';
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
  ],
  template: `
    <h2 mat-dialog-title>{{ choisi().libelleLong }}</h2>
    <mat-dialog-content>
      <div class="chiffre">
        <span class="chiffre__valeur"
          >{{ choisi().valeur }} {{ langue.t(choisi().valeur > 1 ? 'emprunts' : 'emprunt') }}</span
        >
        <span class="chiffre__unite">{{
          langue.t(choisi().valeur > 1 ? 'commencés ce mois-là' : 'commencé ce mois-là')
        }}</span>
      </div>

      <p class="explication">
        {{
          langue.f(
            total() > 1
              ? 'Sur les 12 derniers mois, {total} emprunts ont été enregistrés, soit une moyenne de {moyenne} par mois.'
              : 'Sur les 12 derniers mois, {total} emprunt a été enregistré, soit une moyenne de {moyenne} par mois.',
            { total: total(), moyenne: moyenne() }
          )
        }}
        {{
          langue.f('{mois} représente {part} % du total.', {
            mois: choisi().libelleLong,
            part: part()
          })
        }}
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
            {{ langue.f('Autant que le mois précédent ({precedent}).', { precedent: v.precedent }) }}
          } @else {
            {{
              langue.f('{ecart} par rapport au mois précédent ({precedent}).', {
                ecart: (v.ecart > 0 ? '+' : '') + v.ecart,
                precedent: v.precedent
              })
            }}
          }
        </p>
      }

      <table class="tableau">
        <caption class="visually-hidden">
          {{ langue.t('Emprunts par mois sur 12 mois') }}
        </caption>
        <thead>
          <tr>
            <th scope="col">{{ langue.t('Mois') }}</th>
            <th scope="col" class="num">{{ langue.t('Emprunts') }}</th>
            <th scope="col" class="num">{{ langue.t('Part') }}</th>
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
      <button mat-button type="button" [mat-dialog-close]="true">{{ langue.t('Fermer') }}</button>
    </mat-dialog-actions>
  `,
  styles: `
    [mat-dialog-title] {
      margin-top: var(--bib-space-3);
    }
    .chiffre {
      display: flex;
      align-items: baseline;
      gap: var(--bib-space-2);
      margin-bottom: var(--bib-space-3);
      padding-top: var(--bib-space-2);
      line-height: 1.6;
    }
    .chiffre__valeur {
      font-family: var(--bib-font-display);
      font-size: var(--bib-text-3xl);
      font-weight: 600;
      line-height: 1.6;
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
  protected readonly langue = inject(LangueService);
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
