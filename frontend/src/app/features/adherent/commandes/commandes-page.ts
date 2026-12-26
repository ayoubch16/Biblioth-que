import { LangueService } from '../../../core/i18n/langue.service';
import { TitreLivrePipe } from '../../../shared/pipes/titre-livre.pipe';
import { DateLanguePipe } from '../../../shared/pipes/date-langue.pipe';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { CommandeService } from '../../../core/services/commande.service';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ListSkeleton } from '../../../shared/components/skeleton/list-skeleton';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { PrixPipe } from '../../../shared/pipes/prix.pipe';
import { STATUT_COMMANDE } from '../../../shared/utils/statuts';

/** « Mes commandes » : liste des achats, du plus récent au plus ancien. */
@Component({
  selector: 'app-commandes-page',
  imports: [TitreLivrePipe, 
    RouterLink,
    DateLanguePipe,
    MatButton,
    MatIcon,
    StatusBadge,
    EmptyState,
    ListSkeleton,
    PrixPipe,
  ],
  template: `
    <header class="bib-page-header">
      <h1>{{ langue.t('Mes commandes') }}</h1>
      <p>{{ langue.t('Suivez vos achats de livres, de la validation au retrait.') }}</p>
    </header>

    @if (commandes.error()) {
      <app-empty-state
        variante="erreur"
        icone="cloud_off"
        [titre]="langue.t('Vos commandes n’ont pas pu être chargées')"
      >
        <button mat-stroked-button type="button" (click)="commandes.reload()">{{ langue.t('Réessayer') }}</button>
      </app-empty-state>
    } @else if (commandes.isLoading()) {
      <app-list-skeleton [nombre]="3" />
    } @else {
      <ul class="bib-list">
        @for (c of commandes.value(); track c.id_commande) {
          <li>
            <a class="commande" [routerLink]="[c.id_commande]">
              <div class="commande__entete">
                <span class="commande__numero">{{ langue.f('Commande n° {id}', { id: c.id_commande }) }}</span>
                <app-status-badge [info]="statuts[c.statut]" />
              </div>
              <p class="commande__titres">
                @for (l of c.lignes; track l.id_livre; let last = $last) {
                  {{ (l.livre | titreLivre) }}
                  @if (l.quantite > 1) {
                    ×{{ l.quantite }}
                  }
                  @if (!last) {
                    ,
                  }
                }
              </p>
              <div class="commande__pied">
                <span class="bib-muted">{{ c.date_commande | dateLangue: 'd MMMM y à HH:mm' }}</span>
                <span class="commande__total">{{ c.montant_total | prix }}</span>
                <mat-icon class="commande__fleche bib-sens-rtl" aria-hidden="true">chevron_right</mat-icon>
              </div>
            </a>
          </li>
        } @empty {
          <li>
            <app-empty-state
              icone="receipt_long"
              [titre]="langue.t('Aucune commande pour le moment')"
              [message]="langue.t('Les livres en vente peuvent être ajoutés au panier depuis le catalogue.')"
            >
              <a mat-flat-button routerLink="/catalogue" [queryParams]="{ en_vente: 'true' }"
                >{{ langue.t('Voir les livres en vente') }}</a
              >
            </app-empty-state>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    .commande {
      display: grid;
      gap: var(--bib-space-2);
      padding: var(--bib-space-5);
      border: 1px solid var(--bib-color-border);
      border-radius: var(--bib-radius-lg);
      background: var(--bib-color-surface);
      color: inherit;
      text-decoration: none;
      transition: box-shadow var(--bib-duration) var(--bib-ease);
    }
    .commande:hover {
      box-shadow: var(--bib-shadow-md);
      color: inherit;
    }
    .commande__entete,
    .commande__pied {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--bib-space-2);
    }
    .commande__numero {
      font-family: var(--bib-font-display);
      font-size: var(--bib-text-lg);
      font-weight: var(--bib-weight-semibold);
    }
    .commande__titres {
      margin: 0;
      color: var(--bib-color-text-muted);
    }
    .commande__pied {
      font-size: var(--bib-text-sm);
    }
    .commande__total {
      margin-left: auto;
      font-weight: var(--bib-weight-semibold);
      font-size: var(--bib-text-md);
    }
    .commande__fleche {
      color: var(--bib-color-text-subtle);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommandesPage {
  protected readonly langue = inject(LangueService);
  private readonly service = inject(CommandeService);
  protected readonly commandes = rxResource({
    stream: () => this.service.mesCommandes({ size: 100 }).pipe(map((p) => p.items)),
    defaultValue: [],
  });
  protected readonly statuts = STATUT_COMMANDE;
}
