import { LangueService } from '../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { MatTabLink, MatTabNav, MatTabNavPanel } from '@angular/material/tabs';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CartButton } from '../components/cart-button/cart-button';
import { SiteFooter } from '../components/site-footer/site-footer';
import { SiteHeader } from '../components/site-header/site-header';
import { UserMenu } from '../components/user-menu/user-menu';
import { AssistantPanel } from '../../features/adherent/assistant/assistant-panel';
import { ADHERENT_NAV } from '../navigation';

/**
 * Layout de l'espace adhérent : en-tête du site + barre d'onglets des
 * rubriques personnelles (défilable horizontalement sur mobile),
 * et bouton flottant de l’assistant IA.
 */
@Component({
  selector: 'app-adherent-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    SiteHeader,
    SiteFooter,
    MatTabNav,
    MatTabLink,
    MatTabNavPanel,
    MatIcon,
    CartButton,
    UserMenu,
    AssistantPanel,
  ],
  templateUrl: './adherent-layout.html',
  styleUrl: './adherent-layout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdherentLayout {
  protected readonly langue = inject(LangueService);
  protected readonly nav = ADHERENT_NAV;
}
