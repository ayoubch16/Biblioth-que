import { LangueService } from '../../core/i18n/langue.service';
import { BreakpointObserver } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, computed, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatSidenav, MatSidenavContainer, MatSidenavContent } from '@angular/material/sidenav';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { map } from 'rxjs';
import { BrandLogo } from '../../shared/components/brand-logo/brand-logo';
import { ThemeToggle } from '../../shared/components/theme-toggle/theme-toggle';
import { LangueSelecteur } from '../../shared/components/langue-selecteur/langue-selecteur';
import { UserMenu } from '../components/user-menu/user-menu';
import { ADMIN_NAV } from '../navigation';

/**
 * Layout de l'espace administrateur.
 * - Desktop : sidenav fixe, repliable en « rail » (icônes seules).
 * - Mobile  : sidenav en surimpression, fermée par défaut.
 */
@Component({
  selector: 'app-admin-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatSidenavContainer,
    MatSidenav,
    MatSidenavContent,
    MatIconButton,
    MatIcon,
    MatTooltip,
    BrandLogo,
    ThemeToggle,
    LangueSelecteur,
    UserMenu,
  ],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminLayout {
  protected readonly langue = inject(LangueService);
  protected readonly nav = ADMIN_NAV;

  /** true sous 960 px de large. */
  protected readonly isMobile = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 959.98px)')
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );

  /** Sidenav repliée en rail (desktop uniquement). */
  protected readonly collapsed = signal(false);
  /** Sidenav ouverte (mobile uniquement). */
  protected readonly mobileOpen = signal(false);

  protected readonly rail = computed(() => !this.isMobile() && this.collapsed());

  /** Conteneur du sidenav : Material ne recalcule pas la marge du contenu quand seule la largeur change. */
  private readonly conteneur = viewChild.required(MatSidenavContainer);

  protected toggleMenu(): void {
    if (this.isMobile()) {
      this.mobileOpen.update((open) => !open);
    } else {
      this.collapsed.update((c) => !c);
      this.suivreTransitionLargeur();
    }
  }

  /** Recalcule la marge du contenu à chaque image pendant l’animation de la largeur (200 ms). */
  private suivreTransitionLargeur(): void {
    const debut = performance.now();
    const image = () => {
      this.conteneur().updateContentMargins();
      if (performance.now() - debut < 260) requestAnimationFrame(image);
    };
    requestAnimationFrame(image);
  }

  /** Ferme la sidenav après un clic sur un lien (mobile). */
  protected onNavigate(): void {
    if (this.isMobile()) {
      this.mobileOpen.set(false);
    }
  }
}
