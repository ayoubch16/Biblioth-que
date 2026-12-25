import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { LangueSelecteur } from '../../../shared/components/langue-selecteur/langue-selecteur';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { BrandLogo } from '../../../shared/components/brand-logo/brand-logo';
import { ThemeToggle } from '../../../shared/components/theme-toggle/theme-toggle';
import { NavItem, PUBLIC_NAV } from '../../navigation';

/**
 * En-tête du site (partie publique et espace adhérent).
 * Les actions de droite (connexion, panier, menu utilisateur…) sont projetées
 * via <ng-content> pour que chaque layout choisisse les siennes.
 */
@Component({
  selector: 'app-site-header',
  imports: [
    BrandLogo,
    ThemeToggle,
    RouterLink,
    RouterLinkActive,
    MatButton,
    MatIconButton,
    MatIcon,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    LangueSelecteur,
  ],
  templateUrl: './site-header.html',
  styleUrl: './site-header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteHeader {
  protected readonly langue = inject(LangueService);
  readonly nav = input<readonly NavItem[]>(PUBLIC_NAV);
  /** Sélecteur de langue juste après le bouton de thème (espace adhérent) ; sinon en dernier. */
  readonly langueProche = input(false);
}
