import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { couleurCategorie } from '../../utils/categorie';

/**
 * Couverture générée (pas d'image disponible) : teinte de la catégorie,
 * nervures de reliure, titre en Fraunces et auteur. Purement décorative :
 * le titre est déjà annoncé par le contenu voisin (aria-hidden).
 */
@Component({
  selector: 'app-book-cover',
  template: `
    <span class="cover__nervures"></span>
    @if (taille() === 'sm') {
      <!-- Vignette : lettrine (un titre entier serait illisible à cette taille) -->
      <span class="cover__lettrine">{{ lettrine() }}</span>
    } @else {
      <span class="cover__titre">{{ titre() }}</span>
      <span class="cover__filet"></span>
      <span class="cover__auteur">{{ auteur() }}</span>
    }
  `,
  host: {
    'aria-hidden': 'true',
    '[style.--cover-color]': 'couleur()',
    '[attr.data-taille]': 'taille()',
  },
  styles: `
    :host {
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      gap: var(--bib-space-2);
      aspect-ratio: 2 / 3;
      padding: 14% 12% 12% 18%;
      overflow: hidden;
      border-radius: 3px var(--bib-radius-md) var(--bib-radius-md) 3px;
      background:
        linear-gradient(115deg, rgb(255 255 255 / 12%), transparent 45%), var(--cover-color);
      color: var(--bib-on-cover);
      box-shadow:
        inset 4px 0 0 rgb(0 0 0 / 18%),
        var(--bib-shadow-md);
      container-type: inline-size;
    }
    .cover__nervures {
      position: absolute;
      inset: 0 auto 0 7%;
      width: 3px;
      border-inline: 1px solid rgb(255 255 255 / 22%);
    }
    .cover__titre {
      font-family: var(--bib-font-display);
      font-weight: var(--bib-weight-semibold);
      font-size: clamp(0.8rem, 11cqi, 2rem);
      line-height: 1.12;
      display: -webkit-box;
      -webkit-line-clamp: 5;
      -webkit-box-orient: vertical;
      overflow: hidden;
      overflow-wrap: break-word;
      hyphens: auto;
    }
    .cover__filet {
      width: 28%;
      height: 2px;
      background: currentColor;
      opacity: 0.6;
    }
    .cover__auteur {
      font-size: clamp(0.6rem, 6.5cqi, 0.95rem);
      letter-spacing: 0.04em;
      text-transform: uppercase;
      opacity: 0.85;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    :host([data-taille='sm']) {
      justify-content: center;
      align-items: center;
      padding: 0 0 0 10%;
    }
    .cover__lettrine {
      font-family: var(--bib-font-display);
      font-size: 55cqi;
      font-style: italic;
      font-weight: var(--bib-weight-semibold);
      line-height: 1;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookCover {
  protected readonly langue = inject(LangueService);
  readonly titre = input.required<string>();
  readonly auteur = input('');
  readonly idCategorie = input<number | null>(null);
  /** sm : vignettes (panier, listes) — affiche une lettrine au lieu du titre. */
  readonly taille = input<'sm' | 'md'>('md');

  protected readonly couleur = computed(() => couleurCategorie(this.idCategorie()));

  /** Initiale du titre sans l'article : « La Nuit sacrée » → « N ». */
  protected readonly lettrine = computed(() =>
    this.titre()
      .replace(/^(l['’]|les?\s+|la\s+|une?\s+|the\s+|a\s+)/i, '')
      .charAt(0)
      .toUpperCase(),
  );
}
