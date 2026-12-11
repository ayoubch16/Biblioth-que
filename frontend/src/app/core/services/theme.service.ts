import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';
import { STORAGE_KEYS } from '../config/app.constants';

export type Theme = 'light' | 'dark';

/**
 * Gère le mode clair / sombre.
 * Le thème initial est déjà appliqué par le script inline de index.html
 * (pas de flash) : on le relit depuis l'attribut data-theme de <html>.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly root = this.document.documentElement;

  /** Thème courant. */
  readonly theme = signal<Theme>(
    this.root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light',
  );

  constructor() {
    // Applique et mémorise chaque changement de thème.
    effect(() => {
      const theme = this.theme();
      this.root.setAttribute('data-theme', theme);
      try {
        localStorage.setItem(STORAGE_KEYS.theme, theme);
      } catch {
        // Stockage indisponible (navigation privée) : le choix ne sera pas mémorisé.
      }
    });
  }

  toggle(): void {
    this.theme.update((t) => (t === 'dark' ? 'light' : 'dark'));
  }
}
