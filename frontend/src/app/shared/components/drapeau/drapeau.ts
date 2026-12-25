import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

/**
 * Drapeau dessiné en SVG (les drapeaux emoji ne s'affichent pas sous Windows).
 * « ma » : Maroc (rouge, étoile verte). « fr » : France (bleu, blanc, rouge).
 * `rond` : le drapeau remplit un cercle (il est recadré au centre).
 */
@Component({
  selector: 'app-drapeau',
  host: {
    '[class.drapeau-hote--rond]': 'rond()',
  },
  template: `
    @if (code() === 'ma') {
      <svg
        class="drapeau"
        viewBox="0 0 30 20"
        [attr.preserveAspectRatio]="rond() ? 'xMidYMid slice' : null"
        aria-hidden="true"
        focusable="false"
      >
        <rect width="30" height="20" fill="#C1272D" />
        <polygon
          fill="#006233"
          points="15,4 16.4,8.1 20.7,8.2 17.3,10.7 18.5,14.9 15,12.4 11.5,14.9 12.7,10.7 9.3,8.2 13.6,8.1"
        />
      </svg>
    } @else {
      <svg
        class="drapeau"
        viewBox="0 0 30 20"
        [attr.preserveAspectRatio]="rond() ? 'xMidYMid slice' : null"
        aria-hidden="true"
        focusable="false"
      >
        <rect width="10" height="20" fill="#002395" />
        <rect x="10" width="10" height="20" fill="#FFFFFF" />
        <rect x="20" width="10" height="20" fill="#ED2939" />
      </svg>
    }
  `,
  styles: `
    .drapeau {
      display: inline-block;
      width: 22px;
      height: 15px;
      border-radius: 2px;
      box-shadow: 0 0 0 1px rgb(0 0 0 / 0.15);
      vertical-align: middle;
    }
    :host(.drapeau-hote--rond) {
      display: block;
      width: 100%;
      height: 100%;
    }
    :host(.drapeau-hote--rond) .drapeau {
      width: 100%;
      height: 100%;
      border-radius: 0;
      box-shadow: none;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Drapeau {
  protected readonly langue = inject(LangueService);
  readonly code = input.required<'ma' | 'fr'>();
  readonly rond = input(false);
}
