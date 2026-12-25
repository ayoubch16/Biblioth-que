import { LangueService } from '../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { RouterLink, RouterOutlet } from '@angular/router';
import { AssistantPanel } from '../../features/adherent/assistant/assistant-panel';
import { AuthService } from '../../core/services/auth.service';
import { CartButton } from '../components/cart-button/cart-button';
import { SiteFooter } from '../components/site-footer/site-footer';
import { SiteHeader } from '../components/site-header/site-header';
import { UserMenu } from '../components/user-menu/user-menu';

/** Layout de la partie publique : en-tête, contenu, pied de page. */
@Component({
  selector: 'app-public-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    SiteHeader,
    SiteFooter,
    MatButton,
    UserMenu,
    CartButton,
    AssistantPanel,
  ],
  template: `
    <app-site-header>
      @if (auth.estConnecte()) {
        <a mat-button [routerLink]="auth.accueil()" class="hide-xs">
          {{ auth.estAdmin() ? langue.t('Administration') : langue.t('Mon espace') }}
        </a>
        @if (auth.estAdherent()) {
          <app-cart-button />
        }
        <app-user-menu />
      } @else {
        <a mat-button routerLink="/connexion" class="hide-xs">{{ langue.t('Connexion') }}</a>
        <a mat-flat-button routerLink="/inscription">{{ langue.t('S’inscrire') }}</a>
      }
    </app-site-header>
    <main id="contenu" class="layout-main" tabindex="-1">
      <router-outlet />
    </main>
    <app-site-footer />
    @if (!auth.estConnecte()) {
      <app-assistant-panel />
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      min-height: 100dvh;
    }
    .layout-main {
      flex: 1;
      outline: none;
    }
    @media (max-width: 479.98px) {
      .hide-xs {
        display: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicLayout {
  protected readonly langue = inject(LangueService);
  protected readonly auth = inject(AuthService);
}
