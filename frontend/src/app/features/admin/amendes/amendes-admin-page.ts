import { LangueService, traduire, traduireAvec } from '../../../core/i18n/langue.service';
import { titreDuLivre } from '../../../shared/pipes/titre-livre.pipe';
import { nomComplet } from '../../../shared/pipes/nom-complet.pipe';
import { NomCompletPipe } from '../../../shared/pipes/nom-complet.pipe';
import { TitreLivrePipe } from '../../../shared/pipes/titre-livre.pipe';
import { DateLanguePipe } from '../../../shared/pipes/date-langue.pipe';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MatFormField, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { debounceTime, distinctUntilChanged, filter, map, switchMap } from 'rxjs';
import { AMENDE_PAR_JOUR } from '../../../core/config/app.constants';
import { Amende } from '../../../core/models';
import { AmendeService } from '../../../core/services/amende.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Avatar } from '../../../shared/components/avatar/avatar';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ListSkeleton } from '../../../shared/components/skeleton/list-skeleton';
import { StatCard } from '../../../shared/components/stat-card/stat-card';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { TypedCellDef } from '../../../shared/directives/typed-cell-def';
import { PrixPipe, formatPrix } from '../../../shared/pipes/prix.pipe';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { aujourdhui, joursEntre, pluriel } from '../../../shared/utils/dates';

type FiltrePayee = 'impayees' | 'payees' | 'toutes';
const TAILLE_PAGE = 10;
/** Pour totaliser les impayés (une amende par emprunt en retard : volume modeste). */
const TAILLE_TOTAL = 1000;

/** Admin · Amendes : suivi des retards facturés et encaissement. */
@Component({
  selector: 'app-amendes-admin-page',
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
    StatCard,
    StatusBadge,
    EmptyState,
    ListSkeleton,
    PrixPipe,
  ],
  templateUrl: './amendes-admin-page.html',
  styleUrl: './amendes-admin-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AmendesAdminPage {
  protected readonly langue = inject(LangueService);
  private readonly service = inject(AmendeService);
  private readonly confirm = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly nomComplet = nomComplet;

  protected tarif(): string {
    return traduireAvec('{montant} / jour', { montant: formatPrix(AMENDE_PAR_JOUR) });
  }
  protected readonly colonnes = ['adherent', 'livre', 'retard', 'montant', 'statut', 'actions'];

  protected readonly recherche = new FormControl('', { nonNullable: true });
  private readonly q = toSignal(
    this.recherche.valueChanges.pipe(
      map((v) => v.trim()),
      debounceTime(300),
      distinctUntilChanged(),
    ),
    { initialValue: '' },
  );
  protected readonly payee = signal<FiltrePayee>('impayees');
  protected readonly page = signal(1);
  protected readonly ligneEnCours = signal<number | null>(null);

  protected readonly resultats = rxResource({
    params: () => ({
      payee: this.payee() === 'toutes' ? undefined : this.payee() === 'payees',
      q: this.q() || undefined,
      page: this.page(),
      size: TAILLE_PAGE,
    }),
    stream: ({ params }) => this.service.list(params),
  });

  /** Total restant à encaisser (indépendant des filtres). */
  protected readonly impayees = rxResource({
    stream: () =>
      this.service.list({ payee: false, size: TAILLE_TOTAL }).pipe(
        map((p) => ({
          nombre: p.total,
          montant: p.items.reduce((total, a) => total + a.montant, 0),
        })),
      ),
  });

  constructor() {
    this.recherche.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.page.set(1));
  }

  protected filtrer(valeur: FiltrePayee): void {
    this.payee.set(valeur);
    this.page.set(1);
  }

  protected changerPage(e: PageEvent): void {
    this.page.set(e.pageIndex + 1);
  }

  /** Jours de retard facturés (jusqu'au retour, ou jusqu'à aujourd'hui si non rendu). */
  protected joursRetard(a: Amende): string {
    const fin = a.emprunt.date_retour_effective ?? aujourdhui();
    return pluriel(Math.max(0, joursEntre(a.emprunt.date_retour_prevue, fin)), 'jour');
  }

  protected encaisser(a: Amende): void {
    this.confirm
      .confirmer({
        titre: traduire('Encaisser cette amende ?'),
        message: traduireAvec('{nom} règle {montant} pour le retard de « {titre} ».', { nom: nomComplet(a.utilisateur), montant: formatPrix(a.montant), titre: titreDuLivre(a.emprunt.livre) }),
        get confirmer() { return traduire('Marquer comme payée'); },
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.ligneEnCours.set(a.id_amende);
          return this.service.payer(a.id_amende);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (maj) => {
          this.ligneEnCours.set(null);
          this.notifications.succes(traduireAvec('Amende de {montant} encaissée.', { montant: formatPrix(maj.montant) }));
          this.resultats.reload();
          this.impayees.reload();
        },
        error: () => this.ligneEnCours.set(null),
      });
  }
}
