import { LangueService, traduire, traduireAvec } from '../../../core/i18n/langue.service';
import { titreDuLivre } from '../../../shared/pipes/titre-livre.pipe';
import { nomComplet } from '../../../shared/pipes/nom-complet.pipe';
import { NomCompletPipe } from '../../../shared/pipes/nom-complet.pipe';
import { TitreLivrePipe } from '../../../shared/pipes/titre-livre.pipe';
import { DateLanguePipe } from '../../../shared/pipes/date-langue.pipe';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { rxResource, takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MatFormField, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { Observable, debounceTime, distinctUntilChanged, filter, map, of, switchMap } from 'rxjs';
import { DUREE_EMPRUNT_JOURS } from '../../../core/config/app.constants';
import { Reservation, StatutReservation } from '../../../core/models';
import { NotificationService } from '../../../core/services/notification.service';
import { ReservationService } from '../../../core/services/reservation.service';
import { Avatar } from '../../../shared/components/avatar/avatar';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ListSkeleton } from '../../../shared/components/skeleton/list-skeleton';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { TypedCellDef } from '../../../shared/directives/typed-cell-def';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { aujourdhui, joursEntre, pluriel } from '../../../shared/utils/dates';
import { STATUT_RESERVATION, TRANSITIONS_RESERVATION } from '../../../shared/utils/statuts';

type FiltreStatut = StatutReservation | 'toutes';
const TAILLE_PAGE = 10;

const cle = (r: Pick<Reservation, 'id_utilisateur' | 'id_livre'>) =>
  `${r.id_utilisateur}-${r.id_livre}`;

/**
 * Admin · Réservations. Cycle : en attente → prête (un exemplaire est mis de côté)
 * → honorée (l'adhérent le retire : un prêt est créé). Annulable tant qu'elle n'est pas honorée.
 */
@Component({
  selector: 'app-reservations-admin-page',
  imports: [NomCompletPipe, TitreLivrePipe, 
    ReactiveFormsModule,
    DateLanguePipe,
    MatTableModule,
    TypedCellDef,
    MatPaginator,
    MatFormField,
    MatLabel,
    MatPrefix,
    MatInput,
    MatButtonToggleGroup,
    MatButtonToggle,
    MatButton,
    MatIcon,
    Avatar,
    StatusBadge,
    EmptyState,
    ListSkeleton,
  ],
  templateUrl: './reservations-admin-page.html',
  styleUrl: './reservations-admin-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReservationsAdminPage {
  protected readonly langue = inject(LangueService);
  private readonly service = inject(ReservationService);
  private readonly confirm = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly STATUT_RESERVATION = STATUT_RESERVATION;
  protected readonly nomComplet = nomComplet;
  protected readonly colonnes = ['adherent', 'livre', 'date', 'statut', 'actions'];
  protected readonly cle = cle;

  protected readonly recherche = new FormControl('', { nonNullable: true });
  private readonly q = toSignal(
    this.recherche.valueChanges.pipe(
      map((v) => v.trim()),
      debounceTime(300),
      distinctUntilChanged(),
    ),
    { initialValue: '' },
  );
  /** Par défaut : la file des réservations à traiter. */
  protected readonly statut = signal<FiltreStatut>('en_attente');
  protected readonly page = signal(1);
  protected readonly ligneEnCours = signal<string | null>(null);

  protected readonly resultats = rxResource({
    params: () => ({
      statut: this.statut() === 'toutes' ? undefined : (this.statut() as StatutReservation),
      q: this.q() || undefined,
      page: this.page(),
      size: TAILLE_PAGE,
    }),
    stream: ({ params }) => this.service.list(params),
  });

  protected readonly titreVide = computed(() =>
    this.statut() === 'en_attente'
      ? 'Aucune réservation en attente'
      : this.statut() === 'prete'
        ? 'Aucune réservation prête à retirer'
        : 'Aucune réservation ne correspond',
  );

  constructor() {
    this.recherche.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.page.set(1));
  }

  protected filtrer(statut: FiltreStatut): void {
    this.statut.set(statut);
    this.page.set(1);
  }

  protected changerPage(e: PageEvent): void {
    this.page.set(e.pageIndex + 1);
  }

  protected peut(r: Reservation, statut: StatutReservation): boolean {
    return TRANSITIONS_RESERVATION[r.statut].includes(statut);
  }

  /** « Depuis 3 jours » : ancienneté d'une réservation encore ouverte. */
  protected anciennete(r: Reservation): string {
    const jours = joursEntre(r.date_reservation, aujourdhui());
    return jours <= 0 ? 'Aujourd’hui' : `Depuis ${pluriel(jours, 'jour')}`;
  }

  /** en_attente → prete : un exemplaire disponible est mis de côté. */
  protected mettreDeCote(r: Reservation): void {
    this.executer(
      r,
      of(true),
      'prete',
      traduireAvec('« {titre} » est mis de côté pour {nom}.', { titre: titreDuLivre(r.livre), nom: nomComplet(r.utilisateur) }),
    );
  }

  /** prete → honoree : l'adhérent retire le livre, un prêt est enregistré. */
  protected remettre(r: Reservation): void {
    this.executer(
      r,
      this.confirm.confirmer({
        titre: traduire('Remettre le livre ?'),
        message: traduireAvec('Un prêt de « {titre} » sera enregistré pour {prenom} {nom}, à rendre dans {jours} jours.', { titre: titreDuLivre(r.livre), prenom: r.utilisateur.prenom, nom: r.utilisateur.nom, jours: DUREE_EMPRUNT_JOURS }),
        confirmer: traduire('Enregistrer le prêt'),
      }),
      'honoree',
      traduireAvec('Prêt enregistré : « {titre} » remis à {prenom} {nom}.', { titre: titreDuLivre(r.livre), prenom: r.utilisateur.prenom, nom: r.utilisateur.nom }),
    );
  }

  protected annuler(r: Reservation): void {
    this.executer(
      r,
      this.confirm.confirmer({
        titre: traduire('Annuler cette réservation ?'),
        message:
          r.statut === 'prete'
            ? traduireAvec('L’exemplaire mis de côté pour {prenom} {nom} sera remis en rayon.', { prenom: r.utilisateur.prenom, nom: r.utilisateur.nom })
            : traduireAvec('La réservation de « {titre} » par {prenom} {nom} sera annulée.', { titre: titreDuLivre(r.livre), prenom: r.utilisateur.prenom, nom: r.utilisateur.nom }),
        confirmer: traduire('Annuler la réservation'),
        annuler: traduire('Retour'),
        danger: true,
      }),
      'annulee',
      'Réservation annulée.',
    );
  }

  private executer(
    r: Reservation,
    confirmation: Observable<boolean>,
    statut: StatutReservation,
    succes: string,
  ): void {
    confirmation
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.ligneEnCours.set(cle(r));
          return this.service.changerStatut(r, statut);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.ligneEnCours.set(null);
          this.notifications.succes(succes);
          this.resultats.reload();
        },
        error: () => this.ligneEnCours.set(null),
      });
  }
}
