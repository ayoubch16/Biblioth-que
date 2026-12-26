import { LangueService } from '../../../core/i18n/langue.service';
import { formatPrix } from '../../../shared/pipes/prix.pipe';
import { TitreLivrePipe } from '../../../shared/pipes/titre-livre.pipe';
import { DateLanguePipe } from '../../../shared/pipes/date-langue.pipe';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { map } from 'rxjs';
import { AMENDE_PAR_JOUR } from '../../../core/config/app.constants';
import { Amende } from '../../../core/models';
import { AmendeService } from '../../../core/services/amende.service';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ListSkeleton } from '../../../shared/components/skeleton/list-skeleton';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { PrixPipe } from '../../../shared/pipes/prix.pipe';
import { joursEntre, pluriel } from '../../../shared/utils/dates';

/** « Mes amendes » : montant dû, détail par emprunt en retard. */
@Component({
  selector: 'app-amendes-page',
  imports: [TitreLivrePipe, DateLanguePipe, MatButton, MatIcon, StatusBadge, EmptyState, ListSkeleton, PrixPipe],
  template: `
    <header class="bib-page-header">
      <h1>{{ langue.t('Mes amendes') }}</h1>
      <p>
        {{ langue.f('Chaque jour de retard est facturé {amende}. Le règlement se fait à l’accueil.', { amende: prix(amendeJour) }) }}
      </p>
    </header>

    @if (amendes.error()) {
      <app-empty-state
        variante="erreur"
        icone="cloud_off"
        [titre]="langue.t('Vos amendes n’ont pas pu être chargées')"
      >
        <button mat-stroked-button type="button" (click)="amendes.reload()">{{ langue.t('Réessayer') }}</button>
      </app-empty-state>
    } @else if (amendes.isLoading()) {
      <app-list-skeleton [nombre]="2" />
    } @else {
      <div class="bib-alert" [attr.data-ton]="du() > 0 ? 'danger' : 'success'" role="status">
        <mat-icon aria-hidden="true">{{ du() > 0 ? 'payments' : 'verified' }}</mat-icon>
        <p>
          @if (du() > 0) {
            <strong>{{ du() | prix }}</strong> {{ langue.t('à régler') }} ({{ pluriel(nbImpayees(), 'amende') }}).
            {{ langue.t('Présentez-vous à l’accueil de la bibliothèque.') }}
          } @else {
            {{ langue.t('Vous n’avez aucune amende à régler. Merci de votre ponctualité !') }}
          }
        </p>
      </div>

      @if (amendes.value().length) {
        <h2 class="visually-hidden">{{ langue.t('Détail des amendes') }}</h2>
        <ul class="bib-list liste">
          @for (a of amendes.value(); track a.id_amende) {
            <li class="amende" [class.is-payee]="a.payee">
              <div class="amende__infos">
                <h3 class="amende__titre">{{ (a.emprunt.livre | titreLivre) }}</h3>
                <p class="amende__detail">
                  {{ langue.t('Retour prévu le') }} {{ a.emprunt.date_retour_prevue | dateLangue: 'd MMM y' }}
                  @if (a.emprunt.date_retour_effective; as rendu) {
                    · {{ langue.t('rendu le') }} {{ rendu | dateLangue: 'd MMM y' }} ({{ pluriel(retard(a), 'jour') }} {{ langue.t('de retard') }})
                  }
                </p>
              </div>
              <span class="amende__montant">{{ a.montant | prix }}</span>
              @if (a.payee) {
                <app-status-badge ton="success" icone="check_circle">{{ langue.t('Payée') }}</app-status-badge>
              } @else {
                <app-status-badge ton="danger" icone="error">{{ langue.t('À régler') }}</app-status-badge>
              }
            </li>
          }
        </ul>
      } @else {
        <app-empty-state
          icone="sentiment_satisfied"
          [titre]="langue.t('Aucune amende')"
          [message]="langue.t('Votre historique est vierge.')"
        />
      }
    }
  `,
  styles: `
    .liste {
      margin-top: var(--bib-space-6);
    }
    .amende {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--bib-space-2) var(--bib-space-4);
      padding: var(--bib-space-4) var(--bib-space-5);
      border: 1px solid var(--bib-color-border);
      border-radius: var(--bib-radius-lg);
      background: var(--bib-color-surface);
    }
    .amende.is-payee {
      background: transparent;
    }
    .amende__infos {
      flex: 1 1 260px;
    }
    .amende__titre {
      margin: 0;
      font-size: var(--bib-text-lg);
    }
    .amende__detail {
      margin: 0;
      font-size: var(--bib-text-sm);
      color: var(--bib-color-text-muted);
    }
    .amende__montant {
      font-family: var(--bib-font-display);
      font-size: var(--bib-text-xl);
      font-weight: var(--bib-weight-semibold);
    }
    .is-payee .amende__montant {
      color: var(--bib-color-text-subtle);
      text-decoration: line-through;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AmendesPage {
  protected readonly langue = inject(LangueService);
  private readonly service = inject(AmendeService);

  /** Impayées en premier (ordre de l'API). */
  protected readonly amendes = rxResource({
    stream: () => this.service.mesAmendes({ size: 100 }).pipe(map((p) => p.items)),
    defaultValue: [],
  });

  private readonly impayees = computed(() =>
    this.amendes.error() ? [] : this.amendes.value().filter((a) => !a.payee),
  );
  protected readonly nbImpayees = computed(() => this.impayees().length);
  protected readonly du = computed(() => this.impayees().reduce((s, a) => s + a.montant, 0));

  protected readonly amendeJour = AMENDE_PAR_JOUR;
  protected readonly prix = formatPrix;
  protected readonly pluriel = pluriel;

  protected retard(a: Amende): number {
    return a.emprunt.date_retour_effective
      ? joursEntre(a.emprunt.date_retour_prevue, a.emprunt.date_retour_effective)
      : 0;
  }
}
