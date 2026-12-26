import { LangueService, traduireAvec } from '../../../core/i18n/langue.service';
import { TitreLivrePipe } from '../../../shared/pipes/titre-livre.pipe';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { finalize, map } from 'rxjs';
import {
  ETATS_EXEMPLAIRE,
  EtatExemplaire,
  Exemplaire,
  ExemplaireUpdate,
  STATUTS_EXEMPLAIRE,
  StatutExemplaire,
} from '../../../core/models';
import { ExemplaireService } from '../../../core/services/exemplaire.service';
import { LivreService } from '../../../core/services/livre.service';
import { NotificationService } from '../../../core/services/notification.service';
import { BookCover } from '../../../shared/components/book-cover/book-cover';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ListSkeleton } from '../../../shared/components/skeleton/list-skeleton';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { TypedCellDef } from '../../../shared/directives/typed-cell-def';
import { AuteursPipe } from '../../../shared/pipes/auteurs.pipe';
import { messageErreurChamp } from '../../../shared/utils/form-errors';
import { ETAT_EXEMPLAIRE, STATUT_EXEMPLAIRE } from '../../../shared/utils/statuts';
import { PlurielPipe } from '../../../shared/pipes/pluriel.pipe';

/** Code-barres suivant pour un livre : BIB-<id sur 3 chiffres>-<n° sur 2 chiffres>. */
function codeSuivant(idLivre: number, existants: readonly Exemplaire[]): string {
  const prefixe = `BIB-${String(idLivre).padStart(3, '0')}-`;
  const max = existants
    .map((x) => Number(x.code_barre.slice(prefixe.length)))
    .filter((n) => Number.isInteger(n))
    .reduce((a, b) => Math.max(a, b), 0);
  return `${prefixe}${String(max + 1).padStart(2, '0')}`;
}

/** Admin · Exemplaires d'un livre : ajout, changement d'état et de statut. */
@Component({
  selector: 'app-exemplaires-page',
  imports: [TitreLivrePipe, 
    PlurielPipe,
    ReactiveFormsModule,
    RouterLink,
    MatTableModule,
    TypedCellDef,
    MatFormField,
    MatLabel,
    MatError,
    MatInput,
    MatSelect,
    MatOption,
    MatButton,
    MatIcon,
    BookCover,
    StatusBadge,
    EmptyState,
    ListSkeleton,
    AuteursPipe,
  ],
  templateUrl: './exemplaires-page.html',
  styleUrl: './exemplaires-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExemplairesPage {
  protected readonly langue = inject(LangueService);
  private readonly livres = inject(LivreService);
  private readonly service = inject(ExemplaireService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  /** Paramètre de route :id (livre). */
  readonly id = input.required({ transform: numberAttribute });

  protected readonly livre = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.livres.get(params),
  });
  protected readonly exemplaires = rxResource({
    params: () => this.id(),
    stream: ({ params }) =>
      this.service.list({ livre: params, size: 200 }).pipe(map((p) => p.items)),
  });

  private readonly liste = computed(() =>
    this.exemplaires.hasValue() ? this.exemplaires.value() : [],
  );
  /** Compteurs par statut (dans l'ordre fixe des statuts). */
  protected readonly resume = computed(() =>
    STATUTS_EXEMPLAIRE.map((s) => ({
      info: STATUT_EXEMPLAIRE[s],
      nombre: this.liste().filter((x) => x.statut === s).length,
    })).filter((r) => r.nombre > 0),
  );

  protected readonly colonnes = ['code', 'etat', 'statut'];
  protected readonly etats = ETATS_EXEMPLAIRE;
  protected readonly statuts = STATUTS_EXEMPLAIRE;
  protected readonly infoEtat = ETAT_EXEMPLAIRE;
  protected readonly infoStatut = STATUT_EXEMPLAIRE;
  protected readonly messageErreurChamp = messageErreurChamp;

  protected readonly form = inject(NonNullableFormBuilder).group({
    code_barre: ['', [Validators.required, Validators.pattern(/^[A-Za-z0-9-]{3,30}$/)]],
    etat: ['neuf' as EtatExemplaire, Validators.required],
  });
  protected readonly ajout = signal(false);
  /** code_barre de la ligne en cours de modification. */
  protected readonly ligneEnCours = signal<string | null>(null);

  constructor() {
    // Propose automatiquement le prochain code-barres libre, une fois la liste chargée
    // (avant, on proposerait un code déjà pris).
    effect(() => {
      if (!this.exemplaires.hasValue() || this.exemplaires.isLoading()) return;
      const code = codeSuivant(this.id(), this.liste());
      if (!this.form.controls.code_barre.dirty) this.form.controls.code_barre.setValue(code);
    });
  }

  protected ajouter(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.ajout.set(true);
    this.service
      .create({ code_barre: v.code_barre.trim().toUpperCase(), etat: v.etat, id_livre: this.id() })
      .pipe(
        finalize(() => this.ajout.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (x) => {
          this.notifications.succes(traduireAvec('Exemplaire {code} ajouté.', { code: x.code_barre }));
          this.form.reset({ code_barre: '', etat: 'neuf' });
          this.rafraichir();
        },
        error: () => undefined, // 409 code-barres existant : snackbar globale
      });
  }

  protected changerEtat(x: Exemplaire, etat: EtatExemplaire): void {
    this.modifier(x, { etat });
  }

  protected changerStatut(x: Exemplaire, statut: StatutExemplaire): void {
    this.modifier(x, { statut });
  }

  private modifier(x: Exemplaire, maj: ExemplaireUpdate): void {
    this.ligneEnCours.set(x.code_barre);
    this.service
      .update(x.code_barre, maj)
      .pipe(
        finalize(() => this.ligneEnCours.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.notifications.succes(traduireAvec('Exemplaire {code} mis à jour.', { code: x.code_barre }));
          this.rafraichir();
        },
        // Refus (ex. exemplaire emprunté) : snackbar globale + on recharge pour annuler la sélection
        error: () => this.exemplaires.reload(),
      });
  }

  /** Recharge les exemplaires et la disponibilité du livre. */
  private rafraichir(): void {
    this.exemplaires.reload();
    this.livre.reload();
  }
}
