import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource, takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatAnchor, MatButton, MatIconAnchor } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MatFormField, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { MatTooltip } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import { Emprunt, EmpruntFiltres } from '../../../core/models';
import { EmpruntService } from '../../../core/services/emprunt.service';
import { Avatar } from '../../../shared/components/avatar/avatar';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ListSkeleton } from '../../../shared/components/skeleton/list-skeleton';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { TypedCellDef } from '../../../shared/directives/typed-cell-def';
import { PrixPipe } from '../../../shared/pipes/prix.pipe';
import { amendeEstimee, echeanceEmprunt, lienRelance } from '../../../shared/utils/emprunts';
import { PretForm } from './pret-form';
import { RetourForm } from './retour-form';

const VUES = ['en_cours', 'retard', 'historique'] as const;
type VuePrets = (typeof VUES)[number];
const TAILLE_PAGE = 10;
const MOIS_LONG = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });

const FILTRES_VUE: Record<VuePrets, EmpruntFiltres> = {
  en_cours: { en_cours: true },
  retard: { en_cours: true, en_retard: true },
  historique: { en_cours: false },
};

/**
 * Admin · Prêts & retours : comptoir (prêt, retour) et suivi des emprunts.
 * La vue est dans l'URL (?vue=retard) pour que le tableau de bord puisse y mener.
 */
@Component({
  selector: 'app-prets-page',
  imports: [
    ReactiveFormsModule,
    DatePipe,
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
    MatAnchor,
    MatIconAnchor,
    MatIcon,
    MatTooltip,
    Avatar,
    StatusBadge,
    EmptyState,
    ListSkeleton,
    PrixPipe,
    PretForm,
    RetourForm,
    RouterLink,
  ],
  templateUrl: './prets-page.html',
  styleUrl: './prets-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PretsPage {
  private readonly service = inject(EmpruntService);
  private readonly router = inject(Router);
  private readonly retourForm = viewChild.required(RetourForm);

  /** Paramètre d'URL ?vue= (withComponentInputBinding). */
  readonly vue = input<string>();
  protected readonly vueActive = computed<VuePrets>(() => {
    const v = this.vue();
    return VUES.find((x) => x === v) ?? 'en_cours';
  });

  /** Paramètre d'URL ?mois=2026-11 : liste des emprunts commencés ce mois-là (clic sur le graphique). */
  readonly mois = input<string>();
  /** Mois valide (« YYYY-MM ») ou null. */
  protected readonly moisChoisi = computed<string | null>(() => {
    const m = this.mois();
    return m && /^\d{4}-\d{2}$/.test(m) ? m : null;
  });
  protected readonly libelleMois = computed<string | null>(() => {
    const m = this.moisChoisi();
    if (!m) return null;
    const [annee, mois] = m.split('-').map(Number);
    return MOIS_LONG.format(new Date(annee, mois - 1, 1));
  });

  protected readonly echeanceEmprunt = echeanceEmprunt;
  protected readonly amendeEstimee = amendeEstimee;
  protected readonly lienRelance = lienRelance;

  protected readonly colonnes = computed(() => {
    if (this.moisChoisi()) return ['adherent', 'livre', 'emprunt', 'echeance', 'rendu', 'actions'];
    return this.vueActive() === 'historique'
      ? ['adherent', 'livre', 'emprunt', 'rendu']
      : ['adherent', 'livre', 'emprunt', 'echeance', 'actions'];
  });

  protected readonly recherche = new FormControl('', { nonNullable: true });
  private readonly q = toSignal(
    this.recherche.valueChanges.pipe(
      map((v) => v.trim()),
      debounceTime(300),
      distinctUntilChanged(),
    ),
    { initialValue: '' },
  );
  protected readonly page = signal(1);

  protected readonly resultats = rxResource({
    params: () => ({
      ...this.filtresListe(),
      q: this.q() || undefined,
      page: this.page(),
      size: TAILLE_PAGE,
    }),
    stream: ({ params }) => this.service.list(params),
  });

  /** Nombre de retards, affiché dans le filtre (toujours visible). */
  protected readonly nbRetards = rxResource({
    stream: () => this.service.list({ ...FILTRES_VUE.retard, size: 1 }).pipe(map((p) => p.total)),
  });

  constructor() {
    this.recherche.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.page.set(1));
  }

  /** Un mois choisi remplace la vue : on liste tous les emprunts de ce mois, rendus ou non. */
  private filtresListe(): EmpruntFiltres {
    const mois = this.moisChoisi();
    return mois ? { mois } : FILTRES_VUE[this.vueActive()];
  }

  protected changerVue(vue: VuePrets): void {
    this.page.set(1);
    void this.router.navigate([], {
      queryParams: { vue: vue === 'en_cours' ? null : vue },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected changerPage(e: PageEvent): void {
    this.page.set(e.pageIndex + 1);
  }

  /** Bouton « Retour » d'une ligne : la confirmation se fait dans le panneau de retour. */
  protected preparerRetour(e: Emprunt): void {
    this.retourForm().preparer(e);
  }

  /** Après un prêt ou un retour : la liste et le compteur de retards changent. */
  protected actualiser(): void {
    this.resultats.reload();
    this.nbRetards.reload();
  }
}
