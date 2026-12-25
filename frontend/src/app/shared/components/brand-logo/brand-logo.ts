import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_NAME } from '../../../core/config/app.constants';

/** Logo de la bibliothèque (marque-page + nom), cliquable vers l'accueil. */
@Component({
  selector: 'app-brand-logo',
  imports: [RouterLink],
  template: `
    <a class="brand" [routerLink]="link()" [attr.aria-label]="appName + ', accueil'">
      <svg class="brand__mark" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="4" y="3" width="24" height="26" rx="4" class="brand__book" />
        <path d="M11 3h8v14l-4-3-4 3z" class="brand__ribbon" />
      </svg>
      @if (!compact()) {
        <span class="brand__name">{{ appName }}</span>
      }
    </a>
  `,
  styles: `
    .brand {
      display: inline-flex;
      align-items: center;
      gap: var(--bib-space-2);
      color: var(--bib-color-text);
      text-decoration: none;
    }
    .brand__mark {
      width: 30px;
      height: 30px;
      flex: none;
    }
    .brand__book {
      fill: var(--bib-color-text);
    }
    .brand__ribbon {
      fill: var(--bib-color-primary);
    }
    .brand__name {
      font-family: var(--bib-font-display);
      font-size: var(--bib-text-xl);
      font-weight: var(--bib-weight-semibold);
      letter-spacing: -0.01em;
      font-style: italic;
      white-space: nowrap;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BrandLogo {
  protected readonly langue = inject(LangueService);
  /** Masque le nom (ex. sidenav repliée). */
  readonly compact = input(false);
  /** Destination du clic. */
  readonly link = input<string>('/');
  protected readonly appName = APP_NAME;
}
