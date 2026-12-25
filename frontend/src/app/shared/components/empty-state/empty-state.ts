import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MatIcon } from '@angular/material/icon';

/**
 * État vide ou d'erreur, avec petite illustration (pile de livres en SVG, aux
 * couleurs du thème) et action optionnelle projetée (bouton « Réessayer »…).
 */
@Component({
  selector: 'app-empty-state',
  imports: [MatIcon],
  template: `
    <div class="illu" aria-hidden="true">
      <svg viewBox="0 0 160 110">
        <ellipse cx="80" cy="100" rx="62" ry="6" class="ombre" />
        <rect x="34" y="74" width="92" height="20" rx="3" class="livre livre--1" />
        <rect x="44" y="54" width="76" height="20" rx="3" class="livre livre--2" />
        <rect x="38" y="34" width="84" height="20" rx="3" class="livre livre--3" />
        <rect x="52" y="34" width="6" height="20" class="tranche" />
        <rect x="60" y="54" width="6" height="20" class="tranche" />
        <rect x="50" y="74" width="6" height="20" class="tranche" />
      </svg>
      <span class="illu__icone" [attr.data-variante]="variante()">
        <mat-icon>{{ icone() }}</mat-icon>
      </span>
    </div>
    <h2 class="titre">{{ titre() }}</h2>
    @if (message()) {
      <p class="message">{{ message() }}</p>
    }
    <div class="actions"><ng-content /></div>
  `,
  host: { '[attr.role]': "variante() === 'erreur' ? 'alert' : null" },
  styles: `
    :host {
      display: grid;
      justify-items: center;
      gap: var(--bib-space-2);
      padding: var(--bib-space-12) var(--bib-space-4);
      text-align: center;
    }
    .illu {
      position: relative;
      width: 160px;
      margin-bottom: var(--bib-space-2);
    }
    .ombre {
      fill: var(--bib-color-border);
    }
    .livre--1 {
      fill: var(--bib-cat-2);
    }
    .livre--2 {
      fill: var(--bib-cat-1);
    }
    .livre--3 {
      fill: var(--bib-cat-3);
    }
    .tranche {
      fill: var(--bib-on-cover);
      opacity: 0.5;
    }
    .illu__icone {
      position: absolute;
      top: -6px;
      right: 6px;
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: var(--bib-color-surface-raised);
      box-shadow: var(--bib-shadow-md);
      color: var(--bib-color-primary);
    }
    .illu__icone[data-variante='erreur'] {
      color: var(--bib-color-danger);
    }
    .titre {
      margin: 0;
      font-size: var(--bib-text-xl);
    }
    .message {
      max-width: 46ch;
      margin: 0;
      color: var(--bib-color-text-muted);
    }
    .actions:not(:empty) {
      margin-top: var(--bib-space-3);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyState {
  protected readonly langue = inject(LangueService);
  readonly titre = input.required<string>();
  readonly message = input<string>('');
  readonly icone = input('search_off');
  readonly variante = input<'vide' | 'erreur'>('vide');
}
