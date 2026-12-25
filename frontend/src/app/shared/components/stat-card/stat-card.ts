import { LangueService } from '../../../core/i18n/langue.service';
import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { Ton } from '../../utils/statuts';
import { Skeleton } from '../skeleton/skeleton';

/**
 * Tuile d'indicateur (KPI) : icône, valeur, libellé et détail.
 * Si `lien` est fourni, toute la tuile est cliquable.
 */
@Component({
  selector: 'app-stat-card',
  imports: [NgTemplateOutlet, MatIcon, RouterLink, Skeleton],
  template: `
    <ng-template #contenu>
      <span class="icone" [attr.data-ton]="ton()"
        ><mat-icon aria-hidden="true">{{ icone() }}</mat-icon></span
      >
      <span class="libelle">{{ libelle() }}</span>
      @if (chargement()) {
        <app-skeleton largeur="60%" hauteur="2rem" />
      } @else {
        <span class="valeur" [attr.data-ton]="ton()">{{ valeur() }}</span>
      }
      @if (detail()) {
        <span class="detail">{{ detail() }}</span>
      }
    </ng-template>

    @if (lien(); as l) {
      <a class="tuile tuile--lien" [routerLink]="l" [queryParams]="parametres()">
        <ng-container [ngTemplateOutlet]="contenu" />
      </a>
    } @else {
      <div class="tuile"><ng-container [ngTemplateOutlet]="contenu" /></div>
    }
  `,
  styles: `
    .tuile {
      display: grid;
      grid-template-columns: auto 1fr;
      grid-template-areas: 'icone libelle' 'icone valeur' 'icone detail';
      column-gap: var(--bib-space-4);
      align-items: center;
      height: 100%;
      padding: var(--bib-space-5);
      border: 1px solid var(--bib-color-border);
      border-radius: var(--bib-radius-lg);
      background: var(--bib-color-surface);
      color: inherit;
      text-decoration: none;
    }
    .tuile--lien {
      transition:
        box-shadow var(--bib-duration) var(--bib-ease),
        transform var(--bib-duration) var(--bib-ease);
    }
    .tuile--lien:hover {
      box-shadow: var(--bib-shadow-md);
      transform: translateY(-2px);
      color: inherit;
    }
    .icone {
      grid-area: icone;
      align-self: start;
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border-radius: var(--bib-radius-md);
      background: var(--bib-color-neutral-soft);
      color: var(--bib-color-text-muted);
    }
    .libelle {
      grid-area: libelle;
      font-size: var(--bib-text-sm);
      color: var(--bib-color-text-muted);
    }
    .valeur,
    app-skeleton {
      grid-area: valeur;
    }
    /* Valeur : police sans (pas de display), chiffres proportionnels (skill dataviz) */
    .valeur {
      font-family: var(--bib-font-body);
      font-size: var(--bib-text-2xl);
      font-weight: var(--bib-weight-semibold);
      line-height: 1.2;
      letter-spacing: -0.01em;
    }
    .detail {
      grid-area: detail;
      font-size: var(--bib-text-xs);
      color: var(--bib-color-text-subtle);
    }
    [data-ton='success'].icone {
      background: var(--bib-color-success-soft);
      color: var(--bib-color-success);
    }
    [data-ton='info'].icone {
      background: var(--bib-color-info-soft);
      color: var(--bib-color-info);
    }
    [data-ton='warning'].icone {
      background: var(--bib-color-warning-soft);
      color: var(--bib-color-warning);
    }
    [data-ton='danger'].icone {
      background: var(--bib-color-danger-soft);
      color: var(--bib-color-danger);
    }
    [data-ton='primary'].icone {
      background: var(--bib-color-primary-soft);
      color: var(--bib-color-primary);
    }
    [data-ton='danger'].valeur {
      color: var(--bib-color-danger);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatCard {
  protected readonly langue = inject(LangueService);
  readonly libelle = input.required<string>();
  readonly valeur = input<string | number>('—');
  readonly icone = input('insights');
  readonly ton = input<Ton>('neutral');
  readonly detail = input('');
  readonly lien = input<string | null>(null);
  /** Paramètres d'URL du lien, ex. { vue: 'retard' }. */
  readonly parametres = input<Record<string, string> | null>(null);
  readonly chargement = input(false);
}
