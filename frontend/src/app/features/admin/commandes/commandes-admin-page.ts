import { traduire, traduireAvec } from '../../../core/i18n/langue.service';
import { nomComplet } from '../../../shared/pipes/nom-complet.pipe';
import { NomCompletPipe } from '../../../shared/pipes/nom-complet.pipe';
import { TitreLivrePipe } from '../../../shared/pipes/titre-livre.pipe';
import { LangueService } from '../../../core/i18n/langue.service';
import { DateLanguePipe } from '../../../shared/pipes/date-langue.pipe';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MatFormField, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { Observable, debounceTime, distinctUntilChanged, filter, map, of, switchMap } from 'rxjs';
import { Commande, StatutCommande } from '../../../core/models';
import { CommandeService } from '../../../core/services/commande.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Avatar } from '../../../shared/components/avatar/avatar';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ListSkeleton } from '../../../shared/components/skeleton/list-skeleton';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { TypedCellDef } from '../../../shared/directives/typed-cell-def';
import { PrixPipe } from '../../../shared/pipes/prix.pipe';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { STATUT_COMMANDE, TRANSITIONS_COMMANDE } from '../../../shared/utils/statuts';

type FiltreStatut = StatutCommande | 'toutes';
const TAILLE_PAGE = 10;
/** Nombre de lignes de commande affichées avant « et N autres ». */
const LIGNES_VISIBLES = 2;

/** Libellé de l'action qui mène à chaque statut. */
const ACTION_STATUT: Record<StatutCommande, { libelle: string; icone: string }> = {
  en_attente: { get libelle() { return traduire('Remettre en attente'); }, icone: 'hourglass_top' },
  payee: { get libelle() { return traduire('Marquer comme payée'); }, icone: 'paid' },
  expediee: { get libelle() { return traduire('Marquer comme expédiée'); }, icone: 'local_shipping' },
  livree: { get libelle() { return traduire('Marquer comme livrée'); }, icone: 'task_alt' },
  annulee: { get libelle() { return traduire('Annuler la commande'); }, icone: 'cancel' },
};

/**
 * Admin · Commandes de la boutique : suivi et changement de statut
 * (en attente → payée → expédiée → livrée ; annulation possible avant l'expédition).
 */
@Component({
  selector: 'app-commandes-admin-page',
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
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    Avatar,
    StatusBadge,
    EmptyState,
    ListSkeleton,
    PrixPipe,
  ],
  templateUrl: './commandes-admin-page.html',
  styleUrl: './commandes-admin-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommandesAdminPage {
  protected readonly langue = inject(LangueService);
  private readonly service = inject(CommandeService);
  private readonly confirm = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly STATUT_COMMANDE = STATUT_COMMANDE;
  protected readonly TRANSITIONS = TRANSITIONS_COMMANDE;
  protected readonly ACTION_STATUT = ACTION_STATUT;
  protected readonly LIGNES_VISIBLES = LIGNES_VISIBLES;
  protected readonly colonnes = ['commande', 'client', 'articles', 'montant', 'statut', 'actions'];

  protected readonly recherche = new FormControl('', { nonNullable: true });
  private readonly q = toSignal(
    this.recherche.valueChanges.pipe(
      map((v) => v.trim().replace(/^#/, '')),
      debounceTime(300),
      distinctUntilChanged(),
    ),
    { initialValue: '' },
  );
  protected readonly statut = signal<FiltreStatut>('toutes');
  protected readonly page = signal(1);
  protected readonly ligneEnCours = signal<number | null>(null);

  protected readonly resultats = rxResource({
    params: () => ({
      statut: this.statut() === 'toutes' ? undefined : (this.statut() as StatutCommande),
      q: this.q() || undefined,
      page: this.page(),
      size: TAILLE_PAGE,
    }),
    stream: ({ params }) => this.service.list(params),
  });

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

  protected changerStatut(c: Commande, statut: StatutCommande): void {
    // L'annulation remet les livres en stock : elle est confirmée.
    const confirmation: Observable<boolean> =
      statut === 'annulee'
        ? this.confirm.confirmer({
            titre: traduireAvec('Annuler la commande n° {id} ?', { id: c.id_commande }),
            message: traduireAvec('Les livres de {nom} seront remis en stock. Cette action est définitive.', { nom: nomComplet(c.utilisateur) }),
            confirmer: 'Annuler la commande',
            annuler: traduire('Retour'),
            danger: true,
          })
        : of(true);

    confirmation
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.ligneEnCours.set(c.id_commande);
          return this.service.changerStatut(c.id_commande, statut);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (maj) => {
          this.ligneEnCours.set(null);
          this.notifications.succes(
            traduireAvec('Commande n° {id} : {statut}.', { id: maj.id_commande, statut: STATUT_COMMANDE[maj.statut].libelle.toLowerCase() }),
          );
          this.resultats.reload();
        },
        error: () => this.ligneEnCours.set(null),
      });
  }

  protected nbArticles(c: Commande): number {
    return c.lignes.reduce((n, l) => n + l.quantite, 0);
  }
}
