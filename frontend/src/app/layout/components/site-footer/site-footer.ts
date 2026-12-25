import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_NAME } from '../../../core/config/app.constants';

/** Pied de page de la partie publique et de l'espace adhérent. */
@Component({
  selector: 'app-site-footer',
  imports: [RouterLink],
  template: `
    <footer class="footer">
      <div class="bib-container footer__inner">
        <p class="footer__brand">{{ appName }}</p>
        <nav class="footer__links" [attr.aria-label]="langue.t('Liens du pied de page')">
          <a routerLink="/catalogue">{{ langue.t('Catalogue') }}</a>
          <a routerLink="/connexion">{{ langue.t('Connexion') }}</a>
        </nav>
        <p class="footer__copy">© {{ year }} {{ appName }}</p>
      </div>
    </footer>
  `,
  styles: `
    .footer {
      margin-top: var(--bib-space-16);
      border-top: 1px solid var(--bib-color-border);
      background: var(--bib-color-surface-sunken);
      color: var(--bib-color-text-muted);
      font-size: var(--bib-text-sm);
    }
    .footer__inner {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--bib-space-4) var(--bib-space-8);
      padding-block: var(--bib-space-8);
    }
    .footer__brand {
      margin: 0;
      font-family: var(--bib-font-display);
      font-style: italic;
      font-size: var(--bib-text-lg);
      color: var(--bib-color-text);
    }
    .footer__links {
      display: flex;
      gap: var(--bib-space-4);
    }
    .footer__links a {
      color: inherit;
    }
    .footer__copy {
      margin: 0;
      margin-inline-start: auto;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteFooter {
  protected readonly langue = inject(LangueService);
  protected readonly appName = APP_NAME;
  protected readonly year = new Date().getFullYear();
}
