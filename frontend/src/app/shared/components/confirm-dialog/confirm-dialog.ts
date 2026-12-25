import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogTitle,
} from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';

export interface ConfirmDialogData {
  titre: string;
  message: string;
  /** Libellé du bouton de confirmation (« Confirmer » par défaut). */
  confirmer?: string;
  annuler?: string;
  /** Action destructive : bouton rouge et icône d'avertissement. */
  danger?: boolean;
}

/** Boîte de confirmation générique (ouverte via ConfirmService). */
@Component({
  selector: 'app-confirm-dialog',
  imports: [MatDialogTitle, MatDialogContent, MatDialogActions, MatDialogClose, MatButton, MatIcon],
  template: `
    <h2 mat-dialog-title class="titre">
      @if (data.danger) {
        <mat-icon class="titre__icone" aria-hidden="true">warning</mat-icon>
      }
      {{ data.titre }}
    </h2>
    <mat-dialog-content>
      <p class="message">{{ data.message }}</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" [mat-dialog-close]="false">
        {{ data.annuler ?? 'Annuler' }}
      </button>
      <button
        mat-flat-button
        type="button"
        cdkFocusInitial
        [class.danger]="data.danger"
        [mat-dialog-close]="true"
      >
        {{ data.confirmer ?? 'Confirmer' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .titre {
      display: flex;
      align-items: center;
      gap: var(--bib-space-2);
    }
    .titre__icone {
      color: var(--bib-color-danger);
    }
    .message {
      margin: 0;
      color: var(--bib-color-text-muted);
      white-space: pre-line;
    }
    .danger {
      --mat-button-filled-container-color: var(--bib-color-danger);
      --mat-button-filled-label-text-color: var(--bib-color-surface-raised);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialog {
  protected readonly langue = inject(LangueService);
  protected readonly data = inject<ConfirmDialogData>(MAT_DIALOG_DATA);
}
