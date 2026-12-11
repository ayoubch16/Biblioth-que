import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Composant racine : se contente d'afficher le layout correspondant à la route. */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    <a class="bib-skip-link" href="#contenu">Aller au contenu</a>
    <router-outlet />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
