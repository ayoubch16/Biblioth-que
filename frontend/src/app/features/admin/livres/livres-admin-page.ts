import { LangueService, traduireAvec } from '../../../core/i18n/langue.service';
import { TitreLivrePipe } from '../../../shared/pipes/titre-livre.pipe';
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
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormField, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatSort, MatSortHeader, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, filter, map, switchMap } from 'rxjs';
import { Livre, LivreFiltres } from '../../../core/models';
import { LivreService } from '../../../core/services/livre.service';
import { NotificationService } from '../../../core/services/notification.service';
import { CategorieService } from '../../../core/services/referentiels.service';
import { BookCover } from '../../../shared/components/book-cover/book-cover';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ListSkeleton } from '../../../shared/components/skeleton/list-skeleton';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { AuteursPipe } from '../../../shared/pipes/auteurs.pipe';
import { PrixPipe } from '../../../shared/pipes/prix.pipe';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { TypedCellDef } from '../../../shared/directives/typed-cell-def';
import { pluriel } from '../../../shared/utils/dates';
import { LivreFormData, LivreFormDialog } from './livre-form-dialog';

const TAILLE_PAGE = 10;

/** Admin · Livres : tableau trié, filtré et paginé côté serveur ; ajout, modification, suppression. */
@Component({
  selector: 'app-livres-admin-page',
  imports: [TitreLivrePipe, 
    ReactiveFormsModule,
    RouterLink,
    MatTableModule,
    TypedCellDef,
    MatSort,
    MatSortHeader,
    MatPaginator,
    MatFormField,
    MatLabel,
    MatPrefix,
    MatInput,
    MatSelect,
    MatOption,
    MatButton,
    MatIconButton,
    MatIcon,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    BookCover,
    StatusBadge,
    EmptyState,
    ListSkeleton,
    AuteursPipe,
    PrixPipe,
  ],
  templateUrl: './livres-admin-page.html',
  styleUrl: './livres-admin-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LivresAdminPage {
  protected readonly langue = inject(LangueService);
  private readonly livres = inject(LivreService);
  private readonly dialog = inject(MatDialog);
  private readonly confirm = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly categories = toSignal(inject(CategorieService).all$, { initialValue: [] });
  protected readonly colonnes = [
    'livre',
    'isbn',
    'categorie',
    'annee',
    'exemplaires',
    'vente',
    'actions',
  ];

  // --- Filtres (recherche différée de 300 ms) -------------------------------------
  protected readonly recherche = new FormControl('', { nonNullable: true });
  private readonly q = toSignal(
    this.recherche.valueChanges.pipe(
      map((v) => v.trim()),
      debounceTime(300),
      distinctUntilChanged(),
    ),
    { initialValue: '' },
  );
  protected readonly categorie = signal<number | null>(null);
  protected readonly tri = signal<Sort>({ active: 'titre', direction: 'asc' });
  protected readonly page = signal(1);

  private readonly requete = computed<LivreFiltres>(() => {
    const t = this.tri();
    return {
      q: this.q() || undefined,
      categorie: this.categorie() ?? undefined,
      tri: t.direction ? `${t.direction === 'desc' ? '-' : ''}${t.active}` : 'titre',
      page: this.page(),
      size: TAILLE_PAGE,
    };
  });

  protected readonly resultats = rxResource({
    params: () => this.requete(),
    stream: ({ params }) => this.livres.list(params),
  });

  constructor() {
    // Toute nouvelle recherche repart de la page 1.
    this.recherche.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.page.set(1));
  }

  protected changerCategorie(id: number | null): void {
    this.categorie.set(id);
    this.page.set(1);
  }

  protected changerTri(sort: Sort): void {
    this.tri.set(sort);
    this.page.set(1);
  }

  protected changerPage(e: PageEvent): void {
    this.page.set(e.pageIndex + 1);
  }

  protected ouvrirFormulaire(livre?: Livre): void {
    this.dialog
      .open<LivreFormDialog, LivreFormData, Livre>(LivreFormDialog, {
        data: { livre },
        width: '680px',
        maxWidth: 'calc(100vw - 32px)',
      })
      .afterClosed()
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe((l) => {
        this.notifications.succes(
          livre ? traduireAvec('« {titre} » a été modifié.', { titre: l.titre }) : traduireAvec('« {titre} » a été ajouté.', { titre: l.titre }),
        );
        this.resultats.reload();
      });
  }

  protected supprimer(livre: Livre): void {
    this.confirm
      .confirmer({
        titre: 'Supprimer ce livre ?',
        message: `« ${livre.titre} » et ses ${pluriel(livre.quantite_totale, 'exemplaire')} seront supprimés définitivement.`,
        confirmer: 'Supprimer',
        danger: true,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => this.livres.delete(livre.id_livre)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.notifications.succes(traduireAvec('« {titre} » a été supprimé.', { titre: livre.titre }));
          this.resultats.reload();
        },
        error: () => undefined, // 409 (historique d'emprunts…) : snackbar globale
      });
  }
}
