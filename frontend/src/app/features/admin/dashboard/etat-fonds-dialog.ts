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
import { StatutExemplaire } from '../../../core/models';
import { Segment } from '../../../shared/charts/segmented-bar';

export interface EtatFondsDialogData {
  /** Les statuts, dans l'ordre de la barre. */
  segments: Segment[];
  /** Index du statut cliqué dans `segments`. */
  index: number;
}

/** Ce que signifie chaque statut d'exemplaire, en une phrase pour l'administrateur. */
const SIGNIFICATION: Record<StatutExemplaire, string> = {
  disponible: 'Sur les rayons, prêt à être emprunté ou acheté.',
  emprunte: 'Sorti de la bibliothèque, chez un adhérent. Il doit revenir à la date prévue.',
  reserve: 'Mis de côté pour un adhérent qui doit venir le retirer au comptoir.',
  perdu: 'Introuvable. Il reste compté dans le fonds jusqu’à être remplacé ou retiré.',
};

/**
 * Détail d'un statut de l'état du fonds : son nombre d'exemplaires, sa part du fonds,
 * sa signification, puis le tableau des quatre statuts.
 */
@Component({
  selector: 'app-etat-fonds-dialog',
  imports: [
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    MatDialogClose,
    MatButton,
  ],
  template: `
    <h2 mat-dialog-title>{{ choisi().libelle }}</h2>
    <mat-dialog-content>
      <div class="chiffre">
        <span class="chiffre__valeur"
          >{{ choisi().valeur }} {{ langue.t(choisi().valeur > 1 ? 'exemplaires' : 'exemplaire') }}</span
        >
        <span class="chiffre__unite">{{ langue.f('sur {total} dans le fonds', { total: total() }) }}</span>
      </div>

      <p class="explication">
        {{ signification() }}
        {{ langue.f('Cela représente {part} % du fonds.', { part: part() }) }}
      </p>

      <table class="tableau">
        <caption class="visually-hidden">
          {{ langue.t('Répartition des exemplaires par statut') }}
        </caption>
        <thead>
          <tr>
            <th scope="col">{{ langue.t('Statut') }}</th>
            <th scope="col" class="num">{{ langue.t('Exemplaires') }}</th>
            <th scope="col" class="num">{{ langue.t('Part') }}</th>
          </tr>
        </thead>
        <tbody>
          @for (s of segments(); track s.libelle; let i = $index) {
            <tr [class.courant]="i === index()">
              <td>{{ s.libelle }}</td>
              <td class="num">{{ s.valeur }}</td>
              <td class="num">{{ pourcentage(s.valeur) }} %</td>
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
    .chiffre {
      display: flex;
      align-items: baseline;
      flex-wrap: wrap;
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
      margin: 0 0 var(--bib-space-4);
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
export class EtatFondsDialog {
  protected readonly langue = inject(LangueService);
  private readonly data = inject<EtatFondsDialogData>(MAT_DIALOG_DATA);

  protected readonly segments = computed(() => this.data.segments);
  protected readonly index = computed(() => this.data.index);
  protected readonly choisi = computed(() => this.data.segments[this.data.index]);
  protected readonly total = computed(() => this.data.segments.reduce((s, x) => s + x.valeur, 0));
  protected readonly part = computed(() => this.pourcentage(this.choisi().valeur));
  protected readonly signification = computed(() => {
    const cle = this.choisi().cle as StatutExemplaire | undefined;
    return cle && SIGNIFICATION[cle] ? this.langue.t(SIGNIFICATION[cle]) : '';
  });

  protected pourcentage(valeur: number): number {
    return this.total() > 0 ? Math.round((valeur * 100) / this.total()) : 0;
  }
}
