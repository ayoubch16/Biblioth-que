import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { AmendeService } from '../../../core/services/amende.service';
import { AuthService } from '../../../core/services/auth.service';
import { EmpruntService } from '../../../core/services/emprunt.service';
import { LivreService } from '../../../core/services/livre.service';
import { ReservationService } from '../../../core/services/reservation.service';
import { BookShelf } from '../../../shared/components/book-shelf/book-shelf';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ListSkeleton } from '../../../shared/components/skeleton/list-skeleton';
import { Skeleton } from '../../../shared/components/skeleton/skeleton';
import { StatCard } from '../../../shared/components/stat-card/stat-card';
import { PrixPipe } from '../../../shared/pipes/prix.pipe';
import { pluriel } from '../../../shared/utils/dates';
import { EmpruntItem } from '../components/emprunt-item';
import { PlurielPipe } from '../../../shared/pipes/pluriel.pipe';

/** Nombre d'emprunts affichés dans « À rendre prochainement ». */
const NB_PROCHAINS = 4;
const TOUT = { size: 100 };

/** Tableau de bord de l'adhérent : alertes, indicateurs, échéances, recommandations. */
@Component({
  selector: 'app-dashboard-page',
  imports: [
    PlurielPipe,
    RouterLink,
    MatButton,
    MatIcon,
    StatCard,
    EmpruntItem,
    BookShelf,
    EmptyState,
    ListSkeleton,
    Skeleton,
    PrixPipe,
  ],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPage {
  protected readonly langue = inject(LangueService);
  protected readonly auth = inject(AuthService);
  private readonly livres = inject(LivreService);
  private readonly empruntService = inject(EmpruntService);
  private readonly reservationService = inject(ReservationService);
  private readonly amendeService = inject(AmendeService);

  protected readonly emprunts = rxResource({
    stream: () =>
      this.empruntService.mesEmprunts({ en_cours: true, ...TOUT }).pipe(map((p) => p.items)),
  });
  protected readonly reservations = rxResource({
    stream: () => this.reservationService.mesReservations(TOUT).pipe(map((p) => p.items)),
  });
  protected readonly amendes = rxResource({
    stream: () => this.amendeService.mesAmendes(TOUT).pipe(map((p) => p.items)),
  });
  protected readonly recommandations = rxResource({
    stream: () => this.livres.mesRecommandations(),
  });

  // --- Indicateurs (dérivés, sans logique dans le template) -----------------------
  private readonly enCours = computed(() =>
    this.emprunts.hasValue() ? this.emprunts.value() : [],
  );
  protected readonly enCoursCount = computed(() => this.enCours().length);
  protected readonly nbRetards = computed(() => this.enCours().filter((e) => e.en_retard).length);
  /** Prochaines échéances : retards d'abord, puis par date de retour. */
  protected readonly prochains = computed(() =>
    [...this.enCours()]
      .sort((a, b) => a.date_retour_prevue.localeCompare(b.date_retour_prevue))
      .slice(0, NB_PROCHAINS),
  );

  private readonly resas = computed(() =>
    this.reservations.hasValue() ? this.reservations.value() : [],
  );
  protected readonly nbPretes = computed(
    () => this.resas().filter((r) => r.statut === 'prete').length,
  );
  protected readonly nbResasActives = computed(
    () => this.resas().filter((r) => r.statut === 'en_attente' || r.statut === 'prete').length,
  );

  protected readonly montantImpaye = computed(() =>
    (this.amendes.hasValue() ? this.amendes.value() : [])
      .filter((a) => !a.payee)
      .reduce((s, a) => s + a.montant, 0),
  );

  protected readonly pluriel = pluriel;

  /** Date du jour en toutes lettres, ex. « mercredi 9 décembre ». */
  protected readonly dateDuJour = computed(() =>
    new Intl.DateTimeFormat(this.langue.estArabe() ? 'ar' : 'fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(new Date()),
  );
}
