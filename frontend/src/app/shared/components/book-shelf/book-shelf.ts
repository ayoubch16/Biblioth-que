import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Livre } from '../../../core/models';
import { BookCard } from '../book-card/book-card';
import { BookCardSkeleton } from '../skeleton/skeleton';

/**
 * « Étagère » horizontale de livres (nouveautés, recommandations…).
 * Composant de présentation : le parent fournit les livres et l'état de chargement.
 * Défilement horizontal avec accroche (scroll-snap) sur mobile, grille sur grand écran.
 */
@Component({
  selector: 'app-book-shelf',
  imports: [BookCard, BookCardSkeleton],
  template: `
    <ul class="shelf" [attr.aria-busy]="chargement()" [attr.aria-label]="libelle()">
      @if (chargement()) {
        @for (i of placeholders; track i) {
          <li><app-book-card-skeleton /></li>
        }
      } @else {
        @for (livre of livres(); track livre.id_livre) {
          <li><app-book-card [livre]="livre" /></li>
        }
      }
    </ul>
  `,
  styles: `
    .shelf {
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: minmax(150px, 46%);
      gap: var(--bib-space-5);
      margin: 0;
      padding: var(--bib-space-2) var(--bib-space-1) var(--bib-space-4);
      list-style: none;
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      scrollbar-width: thin;
    }
    .shelf > li {
      scroll-snap-align: start;
    }
    @media (min-width: 600px) {
      .shelf {
        grid-auto-columns: minmax(160px, 30%);
      }
    }
    @media (min-width: 960px) {
      .shelf {
        grid-auto-flow: row;
        grid-template-columns: repeat(var(--colonnes, 6), minmax(0, 1fr));
        overflow: visible;
      }
    }
  `,
  host: { '[style.--colonnes]': 'colonnes()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookShelf {
  protected readonly langue = inject(LangueService);
  readonly livres = input<readonly Livre[]>([]);
  readonly chargement = input(false);
  readonly libelle = input('Livres');
  /** Nombre de colonnes sur grand écran. */
  readonly colonnes = input(6);

  protected readonly placeholders = [1, 2, 3, 4, 5, 6];
}
