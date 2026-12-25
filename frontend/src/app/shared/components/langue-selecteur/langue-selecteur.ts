import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { LANGUES, Langue, LangueService } from '../../../core/i18n/langue.service';
import { Drapeau } from '../drapeau/drapeau';

/**
 * Sélecteur de langue : le bouton rond n'affiche que le drapeau de la langue active.
 * Au clic, les autres langues apparaissent sous le bouton, chacune avec son drapeau et son nom.
 */
@Component({
  selector: 'app-langue-selecteur',
  imports: [Drapeau],
  host: {
    '(document:click)': 'clicHorsSelecteur($event)',
    '(keydown.escape)': 'fermer()',
  },
  template: `
    <div class="langue">
      <button
        type="button"
        class="langue__bouton"
        [attr.aria-expanded]="ouvert()"
        aria-haspopup="listbox"
        [attr.aria-label]="langue.t('Langue') + ' : ' + actuelle().libelle"
        [title]="langue.t('Langue') + ' : ' + actuelle().libelle"
        (click)="basculer()"
      >
        <app-drapeau [code]="actuelle().drapeau" [rond]="true" />
      </button>

      @if (ouvert()) {
        <ul class="langue__liste" role="listbox" [attr.aria-label]="langue.t('Langue')">
          @for (l of autres(); track l.code) {
            <li>
              <button
                type="button"
                class="langue__option"
                role="option"
                [attr.aria-selected]="false"
                (click)="choisir(l.code)"
              >
                <span class="langue__pastille">
                  <app-drapeau [code]="l.drapeau" [rond]="true" />
                </span>
                <span class="langue__nom">{{ l.libelle }}</span>
              </button>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: `
    .langue {
      position: relative;
      display: inline-flex;
    }
    .langue__bouton {
      display: grid;
      place-items: center;
      width: 40px;
      height: 40px;
      padding: 0;
      border-radius: 50%;
      overflow: hidden;
      cursor: pointer;
      background: var(--bib-color-surface);
      border: 2px solid var(--bib-color-border);
      box-shadow: var(--bib-shadow-sm);
      transition: transform var(--bib-duration-fast, 150ms) var(--bib-ease, ease);
    }
    .langue__bouton:hover {
      transform: scale(1.08);
    }
    .langue__bouton:focus-visible,
    .langue__option:focus-visible {
      outline: 2px solid var(--bib-color-focus);
      outline-offset: 2px;
    }
    .langue__liste {
      position: absolute;
      top: calc(100% + var(--bib-space-2));
      inset-inline-end: 0;
      z-index: 20;
      display: flex;
      flex-direction: column;
      gap: var(--bib-space-2);
      margin: 0;
      padding: var(--bib-space-2);
      list-style: none;
      border-radius: var(--bib-radius-lg);
      background: var(--bib-color-surface-raised);
      box-shadow: var(--bib-shadow-md);
    }
    .langue__option {
      display: flex;
      align-items: center;
      gap: var(--bib-space-2);
      width: 100%;
      min-height: 40px;
      padding: 4px var(--bib-space-3) 4px 4px;
      border-radius: var(--bib-radius-pill);
      border: 1px solid var(--bib-color-border);
      background: var(--bib-color-surface);
      color: var(--bib-color-text);
      font: inherit;
      white-space: nowrap;
      cursor: pointer;
    }
    .langue__option:hover {
      background: var(--bib-color-primary-soft);
    }
    .langue__pastille {
      display: block;
      flex: none;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      overflow: hidden;
    }
    .langue__nom {
      font-weight: var(--bib-weight-semibold);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LangueSelecteur {
  protected readonly langue = inject(LangueService);
  private readonly hote = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly ouvert = signal(false);

  protected actuelle() {
    return LANGUES.find((l) => l.code === this.langue.langue()) ?? LANGUES[0];
  }

  /** Les langues qui ne sont pas encore affichées dans le bouton. */
  protected autres() {
    const code: Langue = this.langue.langue();
    return LANGUES.filter((l) => l.code !== code);
  }

  protected basculer(): void {
    this.ouvert.update((o) => !o);
  }

  protected choisir(code: Langue): void {
    this.langue.choisir(code);
    this.fermer();
  }

  protected fermer(): void {
    this.ouvert.set(false);
  }

  protected clicHorsSelecteur(evenement: Event): void {
    if (this.ouvert() && !this.hote.nativeElement.contains(evenement.target as Node)) {
      this.fermer();
    }
  }
}
