import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { ThemeService } from '../../../core/services/theme.service';

/** Bouton de bascule mode clair / mode sombre. */
@Component({
  selector: 'app-theme-toggle',
  imports: [MatIconButton, MatIcon, MatTooltip],
  template: `
    <button
      mat-icon-button
      type="button"
      (click)="themeService.toggle()"
      [attr.aria-label]="label()"
      [matTooltip]="label()"
    >
      <mat-icon>{{ isDark() ? 'light_mode' : 'dark_mode' }}</mat-icon>
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThemeToggle {
  protected readonly langue = inject(LangueService);
  protected readonly themeService = inject(ThemeService);
  protected readonly isDark = computed(() => this.themeService.theme() === 'dark');
  protected readonly label = computed(() =>
    this.isDark() ? 'Passer en mode clair' : 'Passer en mode sombre',
  );
}
