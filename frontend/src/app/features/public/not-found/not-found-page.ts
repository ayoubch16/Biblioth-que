import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LangueService } from '../../../core/i18n/langue.service';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';

/** Page 404. */
@Component({
  selector: 'app-not-found-page',
  imports: [MatButton, RouterLink],
  template: `
    <section class="nf bib-container">
      <p class="nf__code" aria-hidden="true">404</p>
      <h1>{{ langue.t('Cette page s’est égarée dans les rayonnages') }}</h1>
      <p class="bib-muted">{{ langue.t('La page demandée n’existe pas ou a été déplacée.') }}</p>
      <a mat-flat-button routerLink="/">{{ langue.t('Retour à l’accueil') }}</a>
    </section>
  `,
  styles: `
    .nf {
      display: grid;
      justify-items: center;
      text-align: center;
      padding-block: var(--bib-space-16);
    }
    .nf__code {
      margin: 0;
      font-family: var(--bib-font-display);
      font-size: 6rem;
      font-style: italic;
      line-height: 1;
      color: var(--bib-color-primary);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundPage {
  protected readonly langue = inject(LangueService);
}
