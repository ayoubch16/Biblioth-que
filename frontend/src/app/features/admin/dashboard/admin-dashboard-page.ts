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
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { filter, switchMap } from 'rxjs';
import { DEMO_RESET } from '../../../core/config/demo';
import { StatutExemplaire, STATUTS_EXEMPLAIRE } from '../../../core/models';
import { StatsService } from '../../../core/services/stats.service';
import { ChartCard } from '../../../shared/charts/chart-card';
import { ColumnChart, PointColonne } from '../../../shared/charts/column-chart';
import { BarreClassee, RankedBars } from '../../../shared/charts/ranked-bars';
import { Segment, SegmentedBar } from '../../../shared/charts/segmented-bar';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Skeleton } from '../../../shared/components/skeleton/skeleton';
import { StatCard } from '../../../shared/components/stat-card/stat-card';
import { PrixPipe } from '../../../shared/pipes/prix.pipe';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { STATUT_EXEMPLAIRE } from '../../../shared/utils/statuts';
import { PlurielPipe } from '../../../shared/pipes/pluriel.pipe';
import { EmpruntsMoisDialog, EmpruntsMoisDialogData } from './emprunts-mois-dialog';
import { EtatFondsDialog, EtatFondsDialogData } from './etat-fonds-dialog';

const MOIS_COURT = new Intl.DateTimeFormat('fr-FR', { month: 'short' });
const MOIS_LONG = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });

/** « 2026-12 » → Date du 1er du mois. */
const dateMois = (mois: string) => {
  const [y, m] = mois.split('-').map(Number);
  return new Date(y, m - 1, 1);
};

/**
 * Tableau de bord administrateur (formes choisies avec le skill dataviz) :
 * - rangée de tuiles pour les chiffres clés (pas de graphique pour un nombre seul) ;
 * - barre segmentée pour la répartition des exemplaires (un total, 4 parts) ;
 * - histogramme à une série pour les emprunts par mois ;
 * - barres classées pour le top 5 des livres.
 */
@Component({
  selector: 'app-admin-dashboard-page',
  imports: [
    PlurielPipe,
    RouterLink,
    MatButton,
    MatIcon,
    StatCard,
    ChartCard,
    ColumnChart,
    RankedBars,
    SegmentedBar,
    EmptyState,
    Skeleton,
    PrixPipe,
  ],
  templateUrl: './admin-dashboard-page.html',
  styleUrl: './admin-dashboard-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminDashboardPage {
  private readonly statsService = inject(StatsService);
  private readonly confirm = inject(ConfirmService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);
  /** Présent uniquement en mode mock. */
  protected readonly demoReset = inject(DEMO_RESET, { optional: true });

  protected readonly stats = rxResource({ stream: () => this.statsService.dashboard() });
  protected readonly reinitialisation = signal(false);

  protected readonly segmentsExemplaires = computed<Segment[]>(() => {
    if (!this.stats.hasValue()) return [];
    const parStatut = this.stats.value().exemplaires_par_statut;
    return STATUTS_EXEMPLAIRE.map((s: StatutExemplaire) => ({
      libelle: STATUT_EXEMPLAIRE[s].libelle,
      valeur: parStatut[s],
      cle: s,
    }));
  });

  protected readonly empruntsParMois = computed<PointColonne[]>(() =>
    this.stats.hasValue()
      ? this.stats.value().emprunts_par_mois.map((m) => ({
          libelle: MOIS_COURT.format(dateMois(m.mois)).replace('.', ''),
          libelleLong: MOIS_LONG.format(dateMois(m.mois)),
          valeur: m.nb_emprunts,
        }))
      : [],
  );

  protected readonly topLivres = computed<BarreClassee[]>(() =>
    this.stats.hasValue()
      ? this.stats.value().top_livres.map((t) => ({
          libelle: t.livre.titre,
          valeur: t.nb_emprunts,
          lien: ['/catalogue', t.livre.id_livre],
        }))
      : [],
  );

  /** Ouvre le détail d'un mois (colonne cliquée) : montant, variation et tableau des 12 mois. */
  protected ouvrirMois(index: number): void {
    const mois = this.empruntsParMois();
    if (!mois[index]) return;
    const data: EmpruntsMoisDialogData = { mois, index };
    this.dialog.open(EmpruntsMoisDialog, {
      data,
      autoFocus: 'dialog',
      maxWidth: '520px',
      width: '100%',
    });
  }

  /** Ouvre le détail d'un statut de l'état du fonds (part cliquée). */
  protected ouvrirEtat(index: number): void {
    const segments = this.segmentsExemplaires();
    if (!segments[index]) return;
    const data: EtatFondsDialogData = { segments, index };
    this.dialog.open(EtatFondsDialog, {
      data,
      autoFocus: 'dialog',
      maxWidth: '520px',
      width: '100%',
    });
  }

  protected reinitialiserDemo(): void {
    const reset = this.demoReset;
    if (!reset) return;
    this.confirm
      .confirmer({
        titre: 'Réinitialiser les données de démo ?',
        message:
          'Toutes les modifications (emprunts, commandes, comptes créés…) seront perdues et le jeu de données d’origine sera rechargé.',
        confirmer: 'Réinitialiser',
        danger: true,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.reinitialisation.set(true);
          return reset();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      // Rechargement complet : vide aussi les caches (référentiels, panier…)
      .subscribe(() => window.location.reload());
  }
}
