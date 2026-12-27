import { LangueService, traduireAvec } from '../../../core/i18n/langue.service';
import { titreDuLivre } from '../../../shared/pipes/titre-livre.pipe';
import { traduire } from '../../../core/i18n/langue.service';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { filter, finalize, map, switchMap } from 'rxjs';
import { Reservation } from '../../../core/models';
import { NotificationService } from '../../../core/services/notification.service';
import { ReservationService } from '../../../core/services/reservation.service';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ListSkeleton } from '../../../shared/components/skeleton/list-skeleton';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { ReservationItem } from '../components/reservation-item';

const ACTIVES = new Set<Reservation['statut']>(['en_attente', 'prete']);

/** « Mes réservations » : actives (annulables) et passées. */
@Component({
  selector: 'app-reservations-page',
  imports: [RouterLink, MatButton, ReservationItem, EmptyState, ListSkeleton],
  templateUrl: './reservations-page.html',
  styleUrl: './reservations-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReservationsPage {
  protected readonly langue = inject(LangueService);
  private readonly service = inject(ReservationService);
  private readonly confirm = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly reservations = rxResource({
    stream: () => this.service.mesReservations({ size: 100 }).pipe(map((p) => p.items)),
  });

  private readonly toutes = computed(() =>
    this.reservations.hasValue() ? this.reservations.value() : [],
  );
  protected readonly actives = computed(() => this.toutes().filter((r) => ACTIVES.has(r.statut)));
  protected readonly passees = computed(() => this.toutes().filter((r) => !ACTIVES.has(r.statut)));

  /** id_livre de la réservation en cours d'annulation. */
  protected readonly annulation = signal<number | null>(null);

  protected annuler(r: Reservation): void {
    this.confirm
      .confirmer({
        titre: 'Annuler la réservation ?',
        message: traduireAvec('Votre réservation pour « {titre} » sera annulée.', { titre: titreDuLivre(r.livre) }),
        confirmer: 'Annuler la réservation',
        annuler: 'Conserver',
        danger: true,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.annulation.set(r.id_livre);
          return this.service.annuler(r).pipe(finalize(() => this.annulation.set(null)));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.notifications.succes(traduire('Réservation annulée.'));
          this.reservations.reload();
        },
        error: () => undefined, // message affiché par l'errorInterceptor
      });
  }
}
