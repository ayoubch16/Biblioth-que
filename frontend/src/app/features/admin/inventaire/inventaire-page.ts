import { LangueService, langueCourante, traduire } from '../../../core/i18n/langue.service';
import { TitreLivrePipe, titreDuLivre } from '../../../shared/pipes/titre-livre.pipe';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButton, MatIconAnchor } from '@angular/material/button';
import { MatFormField, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import {
  ETATS_EXEMPLAIRE,
  EtatExemplaire,
  Exemplaire,
  STATUTS_EXEMPLAIRE,
  StatutExemplaire,
} from '../../../core/models';
import { ExemplaireService } from '../../../core/services/exemplaire.service';
import { ChartCard } from '../../../shared/charts/chart-card';
import { Segment, SegmentedBar } from '../../../shared/charts/segmented-bar';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ListSkeleton } from '../../../shared/components/skeleton/list-skeleton';
import { Skeleton } from '../../../shared/components/skeleton/skeleton';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { TypedCellDef } from '../../../shared/directives/typed-cell-def';
import { telechargerCsv } from '../../../shared/utils/csv';
import { aujourdhui } from '../../../shared/utils/dates';
import { matchesRecherche } from '../../../shared/utils/recherche';
import { ETAT_EXEMPLAIRE, STATUT_EXEMPLAIRE } from '../../../shared/utils/statuts';

/**
 * L'inventaire porte sur TOUT le fonds : on charge l'ensemble des exemplaires
 * en une requête, puis filtres, pagination et export se font côté client.
 */
const TAILLE_INVENTAIRE = 10_000;
const TAILLE_PAGE = 15;

/**
 * Admin · Inventaire : répartition des exemplaires par statut et par état,
 * liste filtrable et export CSV (ouvrable dans Excel).
 */
@Component({
  selector: 'app-inventaire-page',
  imports: [TitreLivrePipe, 
    ReactiveFormsModule,
    RouterLink,
    MatTableModule,
    TypedCellDef,
    MatPaginator,
    MatFormField,
    MatLabel,
    MatPrefix,
    MatInput,
    MatSelect,
    MatOption,
    MatButton,
    MatIconAnchor,
    MatIcon,
    MatTooltip,
    ChartCard,
    SegmentedBar,
    StatusBadge,
    EmptyState,
    ListSkeleton,
    Skeleton,
  ],
  templateUrl: './inventaire-page.html',
  styleUrl: './inventaire-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InventairePage {
  protected readonly langue = inject(LangueService);
  private readonly service = inject(ExemplaireService);

  protected readonly STATUTS = STATUTS_EXEMPLAIRE;
  protected readonly ETATS = ETATS_EXEMPLAIRE;
  protected readonly STATUT_EXEMPLAIRE = STATUT_EXEMPLAIRE;
  protected readonly ETAT_EXEMPLAIRE = ETAT_EXEMPLAIRE;
  protected readonly colonnes = ['code', 'livre', 'etat', 'statut', 'actions'];

  protected readonly fonds = rxResource({
    stream: () => this.service.list({ size: TAILLE_INVENTAIRE }).pipe(map((p) => p.items)),
  });
  private readonly tous = computed(() => (this.fonds.hasValue() ? this.fonds.value() : []));

  // --- Filtres (côté client) ------------------------------------------------------
  protected readonly recherche = new FormControl('', { nonNullable: true });
  private readonly q = toSignal(
    this.recherche.valueChanges.pipe(
      map((v) => v.trim()),
      debounceTime(250),
      distinctUntilChanged(),
    ),
    { initialValue: '' },
  );
  protected readonly statut = signal<StatutExemplaire | null>(null);
  protected readonly etat = signal<EtatExemplaire | null>(null);
  protected readonly pageIndex = signal(0);
  protected readonly taillePage = TAILLE_PAGE;

  protected readonly filtres = computed(() => {
    const q = this.q();
    const statut = this.statut();
    const etat = this.etat();
    return this.tous().filter(
      (x) =>
        (statut === null || x.statut === statut) &&
        (etat === null || x.etat === etat) &&
        matchesRecherche(q, x.code_barre, x.livre.titre, x.livre.isbn, ...x.livre.auteurs),
    );
  });

  protected readonly pageItems = computed(() => {
    const debut = this.pageIndex() * TAILLE_PAGE;
    return this.filtres().slice(debut, debut + TAILLE_PAGE);
  });

  protected readonly filtreActif = computed(
    () => this.statut() !== null || this.etat() !== null || this.q() !== '',
  );

  // --- Répartition (sur tout le fonds) --------------------------------------------
  /** Matrice statut × état, avec totaux. */
  protected readonly matrice = computed(() => {
    const cellules = new Map<string, number>();
    for (const x of this.tous()) {
      const k = `${x.statut}|${x.etat}`;
      cellules.set(k, (cellules.get(k) ?? 0) + 1);
    }
    const n = (s: StatutExemplaire, e: EtatExemplaire) => cellules.get(`${s}|${e}`) ?? 0;
    return {
      lignes: STATUTS_EXEMPLAIRE.map((s) => ({
        statut: s,
        valeurs: ETATS_EXEMPLAIRE.map((e) => n(s, e)),
        total: ETATS_EXEMPLAIRE.reduce((t, e) => t + n(s, e), 0),
      })),
      totauxEtat: ETATS_EXEMPLAIRE.map((e) => STATUTS_EXEMPLAIRE.reduce((t, s) => t + n(s, e), 0)),
      total: this.tous().length,
    };
  });

  protected readonly segmentsStatut = computed<Segment[]>(() =>
    this.matrice().lignes.map((l) => ({
      libelle: STATUT_EXEMPLAIRE[l.statut].libelle,
      valeur: l.total,
    })),
  );

  protected readonly segmentsEtat = computed<Segment[]>(() =>
    ETATS_EXEMPLAIRE.map((e, i) => ({
      libelle: ETAT_EXEMPLAIRE[e].libelle,
      valeur: this.matrice().totauxEtat[i],
    })),
  );

  constructor() {
    this.recherche.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.pageIndex.set(0));
  }

  protected filtrerStatut(statut: StatutExemplaire | null): void {
    this.statut.set(statut);
    this.pageIndex.set(0);
  }

  protected filtrerEtat(etat: EtatExemplaire | null): void {
    this.etat.set(etat);
    this.pageIndex.set(0);
  }

  protected reinitialiser(): void {
    this.statut.set(null);
    this.etat.set(null);
    this.recherche.setValue('');
    this.pageIndex.set(0);
  }

  protected changerPage(e: PageEvent): void {
    this.pageIndex.set(e.pageIndex);
  }

  /** Noms des auteurs d'un livre, en arabe si la langue est l'arabe et que les noms existent. */
  protected auteursAffiches(l: { auteurs: string[]; auteurs_ar?: string[] }, arabe: boolean): string {
    return (arabe && l.auteurs_ar?.length ? l.auteurs_ar : l.auteurs).join(', ');
  }

  /** Exporte la liste filtrée (ou tout le fonds sans filtre). */
  protected exporter(): void {
    const lignes = this.filtres().map((x: Exemplaire) => [
      x.code_barre,
      titreDuLivre(x.livre),
      this.auteursAffiches(x.livre, langueCourante() === 'ar'),
      x.livre.isbn,
      ETAT_EXEMPLAIRE[x.etat].libelle,
      STATUT_EXEMPLAIRE[x.statut].libelle,
    ]);
    telechargerCsv(
      `inventaire-${aujourdhui()}.csv`,
      [traduire('Code-barres'), traduire('Titre'), traduire('Auteurs'), traduire('ISBN'), traduire('État'), traduire('Statut')],
      lignes,
    );
  }
}
