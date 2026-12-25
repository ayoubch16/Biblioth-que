import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

/** Bloc de chargement animé (remplace les spinners). Masqué des lecteurs d'écran. */
@Component({
  selector: 'app-skeleton',
  template: '',
  host: {
    'aria-hidden': 'true',
    '[style.width]': 'largeur()',
    '[style.height]': 'hauteur()',
    '[style.border-radius]': 'rayon()',
  },
  styles: `
    :host {
      display: block;
      background: linear-gradient(
        90deg,
        var(--bib-color-surface-sunken) 0%,
        var(--bib-color-neutral-soft) 50%,
        var(--bib-color-surface-sunken) 100%
      );
      background-size: 200% 100%;
      animation: bib-shimmer 1.4s ease-in-out infinite;
    }
    @keyframes bib-shimmer {
      from {
        background-position: 100% 0;
      }
      to {
        background-position: -100% 0;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Skeleton {
  protected readonly langue = inject(LangueService);
  readonly largeur = input('100%');
  readonly hauteur = input('1em');
  readonly rayon = input('var(--bib-radius-sm)');
}

/** Squelette d'une carte de livre (grille du catalogue, nouveautés…). */
@Component({
  selector: 'app-book-card-skeleton',
  imports: [Skeleton],
  template: `
    <app-skeleton hauteur="auto" rayon="var(--bib-radius-md)" class="cover" />
    <app-skeleton largeur="85%" hauteur="1.1em" />
    <app-skeleton largeur="55%" hauteur="0.9em" />
  `,
  host: { 'aria-hidden': 'true' },
  styles: `
    :host {
      display: grid;
      gap: var(--bib-space-2);
    }
    .cover {
      aspect-ratio: 2 / 3;
      margin-bottom: var(--bib-space-2);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookCardSkeleton {}
