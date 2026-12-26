import { LangueService, traduireAvec } from '../../../core/i18n/langue.service';
import { traduire } from '../../../core/i18n/langue.service';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injector,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormField, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { MatTooltip } from '@angular/material/tooltip';
import { Observable, filter, switchMap } from 'rxjs';
import { NotificationService } from '../../../core/services/notification.service';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ListSkeleton } from '../../../shared/components/skeleton/list-skeleton';
import { TypedCellDef } from '../../../shared/directives/typed-cell-def';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { matchesRecherche, valeurSaisie } from '../../../shared/utils/recherche';
import { ReferentielDialog, ReferentielDialogData } from './referentiel-dialog';
import { ReferentielConfig, ValeursReferentiel } from './referentiel.config';
import { PlurielPipe } from '../../../shared/pipes/pluriel.pipe';

/** Ligne affichée : identifiant, libellé et valeurs de chaque champ. */
interface Ligne {
  id: number;
  libelle: string;
  valeurs: ValeursReferentiel;
  source: object;
}

/**
 * Page CRUD générique des référentiels (auteurs, éditeurs, catégories).
 * La config arrive par la route (data.config → input grâce à withComponentInputBinding).
 * La liste vient du cache partagé `all$` du service, rechargé après chaque écriture.
 */
@Component({
  selector: 'app-referentiel-page',
  imports: [
    PlurielPipe,
    MatTableModule,
    TypedCellDef,
    MatFormField,
    MatLabel,
    MatPrefix,
    MatInput,
    MatButton,
    MatIconButton,
    MatIcon,
    MatTooltip,
    EmptyState,
    ListSkeleton,
  ],
  templateUrl: './referentiel-page.html',
  styles: `
    .entete {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: var(--bib-space-4);
    }
    .compte {
      font-size: var(--bib-text-sm);
      color: var(--bib-color-text-muted);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReferentielPage {
  protected readonly langue = inject(LangueService);
  private readonly injector = inject(Injector);
  private readonly dialog = inject(MatDialog);
  private readonly confirm = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  readonly config = input.required<ReferentielConfig>();

  /** Service du référentiel (singleton racine), résolu à partir de la config. */
  private readonly service = computed(() => this.injector.get(this.config().service));

  protected readonly items = rxResource({
    params: () => this.service(),
    stream: ({ params }) => params.all$ as Observable<object[]>,
  });

  protected readonly recherche = signal('');
  protected readonly valeurSaisie = valeurSaisie;

  protected readonly lignes = computed<Ligne[]>(() => {
    const cfg = this.config();
    const items = this.items.hasValue() ? this.items.value() : [];
    return items
      .map((item) => ({
        id: cfg.id(item),
        libelle: cfg.libelle(item),
        valeurs: Object.fromEntries(cfg.champs.map((c) => [c.cle, cfg.valeur(item, c.cle)])),
        source: item,
      }))
      .filter((l) => matchesRecherche(this.recherche(), ...Object.values(l.valeurs)));
  });

  protected readonly colonnes = computed(() => [
    ...this.config().champs.map((c) => c.cle),
    'actions',
  ]);

  protected ouvrir(ligne?: Ligne): void {
    const cfg = this.config();
    const data: ReferentielDialogData = {
      titre: ligne ? `${traduire('Modifier')} ${cfg.leNom}` : `${traduire('Ajouter')} ${cfg.unNom}`,
      champs: cfg.champs,
      valeurs: ligne?.valeurs ?? {},
    };
    this.dialog
      .open<ReferentielDialog, ReferentielDialogData, ValeursReferentiel>(ReferentielDialog, {
        data,
        maxWidth: 'calc(100vw - 32px)',
      })
      .afterClosed()
      .pipe(
        filter((v): v is ValeursReferentiel => !!v),
        switchMap((v) => {
          const body = cfg.versCreate(v);
          return ligne ? this.service().update(ligne.id, body) : this.service().create(body);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (item) => this.notifications.succes(traduireAvec('« {libelle} » enregistré.', { libelle: cfg.libelle(item) })),
        error: () => undefined, // 409 (nom de catégorie déjà pris…) : snackbar globale
      });
  }

  protected supprimer(ligne: Ligne): void {
    this.confirm
      .confirmer({
        titre: 'Supprimer ?',
        message: `« ${ligne.libelle} » sera supprimé définitivement. Impossible s’il est encore utilisé par des livres.`,
        confirmer: 'Supprimer',
        danger: true,
      })
      .pipe(
        filter(Boolean),
        switchMap(() => this.service().delete(ligne.id)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => this.notifications.succes(traduireAvec('« {libelle} » supprimé.', { libelle: ligne.libelle })),
        error: () => undefined, // 409 encore utilisé : snackbar globale
      });
  }
}
