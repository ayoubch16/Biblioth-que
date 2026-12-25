import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { LangueService } from './core/i18n/langue.service';
import { RouterOutlet } from '@angular/router';

/** Composant racine : se contente d'afficher le layout correspondant à la route. */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    <a class="bib-skip-link" href="#contenu">{{ langue.t('Aller au contenu') }}</a>
    <router-outlet />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly langue = inject(LangueService);
}
