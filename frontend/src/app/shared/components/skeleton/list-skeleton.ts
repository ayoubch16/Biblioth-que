import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Skeleton } from './skeleton';

/** Liste de lignes de chargement (pages en liste : emprunts, commandes…). */
@Component({
  selector: 'app-list-skeleton',
  imports: [Skeleton],
  template: `
    @for (i of lignes(); track i) {
      <div class="ligne">
        <app-skeleton largeur="52px" hauteur="72px" />
        <div class="textes">
          <app-skeleton largeur="55%" hauteur="1.1em" />
          <app-skeleton largeur="35%" hauteur="0.9em" />
          <app-skeleton largeur="70%" hauteur="0.9em" />
        </div>
      </div>
    }
  `,
  host: { 'aria-busy': 'true', 'aria-label': 'Chargement' },
  styles: `
    :host {
      display: grid;
      gap: var(--bib-space-3);
    }
    .ligne {
      display: flex;
      gap: var(--bib-space-4);
      padding: var(--bib-space-4);
      border: 1px solid var(--bib-color-border);
      border-radius: var(--bib-radius-lg);
    }
    .textes {
      flex: 1;
      display: grid;
      gap: var(--bib-space-2);
      align-content: center;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListSkeleton {
  protected readonly langue = inject(LangueService);
  readonly nombre = input(3);
  protected readonly lignes = computed(() => Array.from({ length: this.nombre() }, (_, i) => i));
}
