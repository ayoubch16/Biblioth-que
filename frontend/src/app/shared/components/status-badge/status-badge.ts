import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { InfoStatut, Ton } from '../../utils/statuts';

/**
 * Badge coloré de statut. Deux usages :
 *   <app-status-badge [info]="STATUT_EXEMPLAIRE[x.statut]" />
 *   <app-status-badge ton="danger" icone="warning">En retard</app-status-badge>
 */
@Component({
  selector: 'app-status-badge',
  imports: [MatIcon],
  template: `
    @if (info()?.icone ?? icone(); as ic) {
      <mat-icon aria-hidden="true">{{ ic }}</mat-icon>
    }
    <span>{{ info()?.libelle }}<ng-content /></span>
  `,
  host: {
    class: 'badge',
    '[attr.data-ton]': 'info()?.ton ?? ton()',
  },
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 10px 2px 8px;
      border-radius: var(--bib-radius-pill);
      font-size: var(--bib-text-xs);
      font-weight: var(--bib-weight-semibold);
      line-height: 1.6;
      white-space: nowrap;
      background: var(--bib-color-neutral-soft);
      color: var(--bib-color-text-muted);
    }
    mat-icon {
      width: 14px;
      height: 14px;
      font-size: 14px;
    }
    :host([data-ton='success']) {
      background: var(--bib-color-success-soft);
      color: var(--bib-color-success);
    }
    :host([data-ton='info']) {
      background: var(--bib-color-info-soft);
      color: var(--bib-color-info);
    }
    :host([data-ton='warning']) {
      background: var(--bib-color-warning-soft);
      color: var(--bib-color-warning);
    }
    :host([data-ton='danger']) {
      background: var(--bib-color-danger-soft);
      color: var(--bib-color-danger);
    }
    :host([data-ton='primary']) {
      background: var(--bib-color-primary-soft);
      color: var(--bib-color-primary);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusBadge {
  protected readonly langue = inject(LangueService);
  /** Statut prédéfini (libellé + ton + icône), cf. shared/utils/statuts.ts. */
  readonly info = input<InfoStatut | null>(null);
  /** Utilisés quand `info` n'est pas fourni (libellé projeté). */
  readonly ton = input<Ton>('neutral');
  readonly icone = input<string | null>(null);
}
