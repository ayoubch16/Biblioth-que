import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

/**
 * Mise en page commune aux pages de connexion et d'inscription :
 * panneau éditorial (desktop) + carte contenant le formulaire projeté.
 */
@Component({
  selector: 'app-auth-shell',
  template: `
    <div class="shell bib-container">
      <aside class="shell__aside" aria-hidden="true">
        <svg class="shell__ornement" viewBox="0 0 120 120">
          <rect class="shell__livre" x="18" y="10" width="84" height="100" rx="8" />
          <path class="shell__signet" d="M44 10h28v52l-14-10-14 10z" />
        </svg>
        <blockquote class="shell__citation">
          {{ langue.t('« Une bibliothèque, c’est le carrefour de tous les rêves de l’humanité. »') }}
          <cite>{{ langue.t('Julien Green') }}</cite>
        </blockquote>
      </aside>

      <section class="shell__card">
        <p class="bib-eyebrow">{{ surtitre() }}</p>
        <h1 class="shell__titre">{{ titre() }}</h1>
        <p class="shell__sous-titre">{{ sousTitre() }}</p>
        <ng-content />
      </section>
    </div>
  `,
  styles: `
    .shell {
      display: grid;
      gap: var(--bib-space-8);
      align-items: stretch;
      padding-block: var(--bib-space-10) var(--bib-space-12);
    }
    .shell__aside {
      display: none;
      position: relative;
      overflow: hidden;
      padding: var(--bib-space-10);
      border-radius: var(--bib-radius-xl);
      background:
        radial-gradient(
          90% 70% at 20% 10%,
          color-mix(in srgb, var(--bib-color-primary) 35%, transparent),
          transparent 70%
        ),
        var(--bib-cat-2);
      color: var(--bib-on-cover);
    }
    .shell__ornement {
      position: absolute;
      right: -30px;
      bottom: -20px;
      width: 260px;
    }
    .shell__livre {
      fill: currentColor;
      opacity: 0.12;
    }
    .shell__signet {
      fill: var(--bib-color-primary);
      opacity: 0.55;
    }
    .shell__citation {
      position: relative;
      margin: auto 0 0;
      font-family: var(--bib-font-display);
      font-size: var(--bib-text-2xl);
      font-style: italic;
      line-height: var(--bib-leading-snug);
    }
    .shell__citation cite {
      display: block;
      margin-top: var(--bib-space-4);
      font-family: var(--bib-font-body);
      font-size: var(--bib-text-sm);
      font-style: normal;
      opacity: 0.85;
    }
    .shell__card {
      width: 100%;
      max-width: 460px;
      margin-inline: auto;
      padding: var(--bib-space-8) var(--bib-space-6);
      border: 1px solid var(--bib-color-border);
      border-radius: var(--bib-radius-xl);
      background: var(--bib-color-surface);
      box-shadow: var(--bib-shadow-md);
    }
    .shell__titre {
      font-size: var(--bib-text-3xl);
    }
    .shell__sous-titre {
      color: var(--bib-color-text-muted);
    }
    @media (min-width: 960px) {
      .shell {
        grid-template-columns: 1fr 1fr;
      }
      .shell__aside {
        display: flex;
      }
      .shell__card {
        padding: var(--bib-space-10);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthShell {
  protected readonly langue = inject(LangueService);
  readonly surtitre = input('');
  readonly titre = input.required<string>();
  readonly sousTitre = input('');
}
