import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatDivider } from '@angular/material/divider';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { Avatar } from '../../../shared/components/avatar/avatar';

/** Avatar de l'utilisateur connecté + menu (espace, profil, déconnexion). */
@Component({
  selector: 'app-user-menu',
  imports: [Avatar, MatMenu, MatMenuItem, MatMenuTrigger, MatIcon, MatDivider, RouterLink],
  template: `
    @if (auth.utilisateur(); as u) {
      <button type="button" class="trigger" [matMenuTriggerFor]="menu">
        <!-- Nom accessible par le contenu (et non aria-label) : les initiales sont décoratives -->
        <span class="visually-hidden">Menu de {{ u.prenom }} {{ u.nom }}</span>
        <app-avatar [personne]="u" [taille]="36" />
      </button>

      <mat-menu #menu="matMenu" xPosition="before">
        <div class="user-menu__contenu">
        <div class="entete">
          <strong>{{ u.prenom }} {{ u.nom }}</strong>
          <span class="entete__email">{{ u.email }}</span>
          <span class="entete__role">{{ auth.estAdmin() ? 'Administrateur' : 'Adhérent' }}</span>
        </div>
        <mat-divider />
        <a mat-menu-item [routerLink]="auth.accueil()">
          <mat-icon>{{ auth.estAdmin() ? 'admin_panel_settings' : 'space_dashboard' }}</mat-icon>
          <span>{{ libelleEspace() }}</span>
        </a>
        <a mat-menu-item [routerLink]="auth.profil()">
          <mat-icon>person</mat-icon>
          <span>{{ langue.t('Mon profil') }}</span>
        </a>
        <a mat-menu-item routerLink="/catalogue">
          <mat-icon>menu_book</mat-icon>
          <span>{{ langue.t('Catalogue') }}</span>
        </a>
        <mat-divider />
        <button mat-menu-item type="button" (click)="auth.logout()">
          <mat-icon>logout</mat-icon>
          <span>{{ langue.t('Se déconnecter') }}</span>
        </button>
        </div>
      </mat-menu>
    }
  `,
  styles: `
    /* Même hauteur et même axe que le sélecteur de langue et le bouton de thème (40 px). */
    :host {
      display: flex;
      align-items: center;
    }
    .trigger {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      padding: 0;
      box-sizing: border-box;
      border: 0;
      border-radius: 50%;
      background: none;
      cursor: pointer;
      transition: box-shadow var(--bib-duration-fast) var(--bib-ease);
    }
    .trigger:hover {
      box-shadow: 0 0 0 3px var(--bib-color-primary-soft);
    }
    /* Contenu du menu aligné à gauche, même en arabe (le panneau reste sous l’avatar). */
    .user-menu__contenu {
      direction: ltr;
      text-align: left;
    }
    .user-menu__contenu [mat-menu-item] {
      text-align: left;
      justify-content: flex-start;
    }
    .entete {
      display: grid;
      gap: 2px;
      padding: var(--bib-space-3) var(--bib-space-4);
      min-width: 220px;
    }
    .entete__email {
      color: var(--bib-color-text-muted);
      font-size: var(--bib-text-sm);
    }
    .entete__role {
      justify-self: start;
      margin-top: var(--bib-space-1);
      padding: 1px var(--bib-space-2);
      border-radius: var(--bib-radius-pill);
      background: var(--bib-color-primary-soft);
      color: var(--bib-color-primary);
      font-size: var(--bib-text-xs);
      font-weight: var(--bib-weight-semibold);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserMenu {
  protected readonly langue = inject(LangueService);
  protected readonly auth = inject(AuthService);
  protected readonly libelleEspace = computed(() =>
    this.auth.estAdmin() ? 'Administration' : 'Mon espace',
  );
}
