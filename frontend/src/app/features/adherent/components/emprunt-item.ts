import { LangueService } from '../../../core/i18n/langue.service';
import { TitreLivrePipe } from '../../../shared/pipes/titre-livre.pipe';
import { DateLanguePipe } from '../../../shared/pipes/date-langue.pipe';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Emprunt } from '../../../core/models';
import { BookCover } from '../../../shared/components/book-cover/book-cover';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { AuteursPipe } from '../../../shared/pipes/auteurs.pipe';
import { PrixPipe } from '../../../shared/pipes/prix.pipe';
import { amendeEstimee, echeanceEmprunt } from '../../../shared/utils/emprunts';

/** Ligne d'emprunt (tableau de bord et page « Mes emprunts »). Retard mis en évidence. */
@Component({
  selector: 'app-emprunt-item',
  imports: [TitreLivrePipe, RouterLink, DateLanguePipe, BookCover, StatusBadge, AuteursPipe, PrixPipe],
  template: `
    <article class="item" [class.is-retard]="emprunt().en_retard">
      <app-book-cover
        class="item__cover"
        taille="sm"
        [titre]="(emprunt().livre | titreLivre)"
        [idCategorie]="emprunt().livre.id_categorie"
      />
      <div class="item__corps">
        <h3 class="item__titre">
          <a [routerLink]="['/catalogue', emprunt().livre.id_livre]">{{ (emprunt().livre | titreLivre) }}</a>
        </h3>
        <p class="item__auteurs">{{ emprunt().livre.auteurs | auteurs }}</p>
        <p class="item__dates">
          {{ langue.t('Emprunté le') }} {{ emprunt().date_emprunt | dateLangue: 'd MMM y' }} ·
          @if (emprunt().date_retour_effective; as rendu) {
            {{ langue.t('rendu le') }} {{ rendu | dateLangue: 'd MMM y' }}
          } @else {
            {{ langue.t('retour prévu le') }} <strong>{{ emprunt().date_retour_prevue | dateLangue: 'd MMM y' }}</strong>
          }
          <span class="item__code">· {{ emprunt().code_barre }}</span>
        </p>
      </div>
      <div class="item__statut">
        <app-status-badge [info]="echeance()" />
        @if (amende() > 0) {
          <span class="item__amende">{{ langue.t('Amende estimée') }} : {{ amende() | prix }}</span>
        }
      </div>
    </article>
  `,
  styles: `
    .item {
      display: grid;
      grid-template-columns: 52px 1fr;
      gap: var(--bib-space-2) var(--bib-space-4);
      padding: var(--bib-space-4);
      border: 1px solid var(--bib-color-border);
      border-radius: var(--bib-radius-lg);
      background: var(--bib-color-surface);
    }
    .item.is-retard {
      border-color: color-mix(in srgb, var(--bib-color-danger) 45%, var(--bib-color-border));
      box-shadow: inset 4px 0 0 var(--bib-color-danger);
    }
    .item__cover {
      grid-row: span 2;
      align-self: start;
    }
    .item__titre {
      margin: 0;
      font-size: var(--bib-text-lg);
    }
    .item__titre a {
      color: inherit;
      text-decoration: none;
    }
    .item__titre a:hover {
      color: var(--bib-color-primary);
    }
    .item__auteurs,
    .item__dates {
      margin: 0;
      font-size: var(--bib-text-sm);
      color: var(--bib-color-text-muted);
    }
    .item__code {
      font-family: var(--bib-font-mono);
      font-size: var(--bib-text-xs);
    }
    .item__statut {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--bib-space-2) var(--bib-space-3);
    }
    .item__amende {
      font-size: var(--bib-text-sm);
      font-weight: var(--bib-weight-semibold);
      color: var(--bib-color-danger);
    }
    @media (min-width: 720px) {
      .item {
        grid-template-columns: 52px 1fr auto;
        align-items: center;
      }
      .item__cover {
        grid-row: auto;
      }
      .item__statut {
        flex-direction: column;
        align-items: flex-end;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmpruntItem {
  protected readonly langue = inject(LangueService);
  readonly emprunt = input.required<Emprunt>();
  protected readonly echeance = computed(() => echeanceEmprunt(this.emprunt()));
  protected readonly amende = computed(() => amendeEstimee(this.emprunt()));
}
