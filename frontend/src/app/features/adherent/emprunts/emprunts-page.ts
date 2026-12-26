import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { AMENDE_PAR_JOUR, DUREE_EMPRUNT_JOURS } from '../../../core/config/app.constants';
import { EmpruntService } from '../../../core/services/emprunt.service';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ListSkeleton } from '../../../shared/components/skeleton/list-skeleton';
import { formatPrix } from '../../../shared/pipes/prix.pipe';
import { EmpruntItem } from '../components/emprunt-item';

type Onglet = 'en_cours' | 'historique';

/** « Mes emprunts » : en cours (retards en premier) et historique. */
@Component({
  selector: 'app-emprunts-page',
  imports: [
    RouterLink,
    MatButton,
    MatIcon,
    MatButtonToggleGroup,
    MatButtonToggle,
    EmpruntItem,
    EmptyState,
    ListSkeleton,
  ],
  template: `
    <header class="bib-page-header">
      <h1>{{ langue.t('Mes emprunts') }}</h1>
      <p>
        {{ langue.f('Durée de prêt : {duree} jours. Chaque jour de retard est facturé {amende}.', { duree, amende: prix(amendeJour) }) }}
      </p>
    </header>

    <mat-button-toggle-group
      class="onglets"
      [value]="onglet()"
      (change)="onglet.set($event.value)"
      [attr.aria-label]="langue.t('Afficher les emprunts')"
      hideSingleSelectionIndicator
    >
      <mat-button-toggle value="en_cours">{{ langue.f('En cours ({n})', { n: enCours().length }) }}</mat-button-toggle>
      <mat-button-toggle value="historique"
        >{{ langue.f('Historique ({n})', { n: historique().length }) }}</mat-button-toggle
      >
    </mat-button-toggle-group>

    @if (emprunts.error()) {
      <app-empty-state
        variante="erreur"
        icone="cloud_off"
        [titre]="langue.t('Vos emprunts n’ont pas pu être chargés')"
      >
        <button mat-stroked-button type="button" (click)="emprunts.reload()">{{ langue.t('Réessayer') }}</button>
      </app-empty-state>
    } @else if (emprunts.isLoading()) {
      <app-list-skeleton [nombre]="3" />
    } @else {
      <h2 class="visually-hidden">
        {{ onglet() === 'en_cours' ? langue.t('Emprunts en cours') : langue.t('Historique des emprunts') }}
      </h2>
      <ul class="bib-list">
        @for (e of affiches(); track e.id_emprunt) {
          <li><app-emprunt-item [emprunt]="e" /></li>
        } @empty {
          <li>
            @if (onglet() === 'en_cours') {
              <app-empty-state
                icone="local_library"
                [titre]="langue.t('Aucun emprunt en cours')"
                [message]="langue.t('Les livres empruntés au comptoir apparaîtront ici.')"
              >
                <a mat-flat-button routerLink="/catalogue">
                  <mat-icon>menu_book</mat-icon>
                  {{ langue.t('Explorer le catalogue') }}
                </a>
              </app-empty-state>
            } @else {
              <app-empty-state icone="history" [titre]="langue.t('Pas encore d’historique')" />
            }
          </li>
        }
      </ul>
    }
  `,
  styles: `
    .onglets {
      margin-bottom: var(--bib-space-6);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmpruntsPage {
  protected readonly langue = inject(LangueService);
  private readonly service = inject(EmpruntService);

  protected readonly emprunts = rxResource({
    stream: () => this.service.mesEmprunts({ size: 100 }).pipe(map((p) => p.items)),
  });

  protected readonly onglet = signal<Onglet>('en_cours');
  private readonly tous = computed(() => (this.emprunts.hasValue() ? this.emprunts.value() : []));

  /** En cours : échéance la plus proche (donc retards) en premier. */
  protected readonly enCours = computed(() =>
    this.tous()
      .filter((e) => !e.date_retour_effective)
      .sort((a, b) => a.date_retour_prevue.localeCompare(b.date_retour_prevue)),
  );
  /** Historique : le plus récent en premier (ordre de l'API). */
  protected readonly historique = computed(() =>
    this.tous().filter((e) => !!e.date_retour_effective),
  );
  protected readonly affiches = computed(() =>
    this.onglet() === 'en_cours' ? this.enCours() : this.historique(),
  );

  protected readonly duree = DUREE_EMPRUNT_JOURS;
  protected readonly amendeJour = AMENDE_PAR_JOUR;
  protected readonly prix = formatPrix;
}
