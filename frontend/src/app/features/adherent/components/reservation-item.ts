import { LangueService } from '../../../core/i18n/langue.service';
import { TitreLivrePipe } from '../../../shared/pipes/titre-livre.pipe';
import { DateLanguePipe } from '../../../shared/pipes/date-langue.pipe';
import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { Reservation } from '../../../core/models';
import { BookCover } from '../../../shared/components/book-cover/book-cover';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { AuteursPipe } from '../../../shared/pipes/auteurs.pipe';
import { STATUT_RESERVATION } from '../../../shared/utils/statuts';

/** Explication affichée sous chaque réservation active. */
const AIDE: Partial<Record<Reservation['statut'], string>> = {
  en_attente: 'Nous vous préviendrons dès qu’un exemplaire sera mis de côté pour vous.',
  prete: 'Un exemplaire vous attend à l’accueil : présentez-vous avec votre carte.',
};

/** Ligne de réservation (composant de présentation) ; émet la demande d'annulation. */
@Component({
  selector: 'app-reservation-item',
  imports: [TitreLivrePipe, RouterLink, DateLanguePipe, MatButton, MatIcon, BookCover, StatusBadge, AuteursPipe],
  template: `
    @let r = reservation();
    <article class="resa" [attr.data-statut]="r.statut">
      <app-book-cover
        class="resa__cover"
        taille="sm"
        [titre]="(r.livre | titreLivre)"
        [idCategorie]="r.livre.id_categorie"
      />
      <div class="resa__corps">
        <h3 class="resa__titre">
          <a [routerLink]="['/catalogue', r.livre.id_livre]">{{ (r.livre | titreLivre) }}</a>
        </h3>
        <p class="resa__meta">
          {{ r.livre.auteurs | auteurs }} · {{ langue.t('réservé le') }} {{ r.date_reservation | dateLangue: 'd MMM y' }}
        </p>
        @if (aide(); as texte) {
          <p class="resa__aide">{{ texte }}</p>
        }
      </div>
      <div class="resa__actions">
        <app-status-badge [info]="statut()" />
        @if (annulable()) {
          <button
            mat-button
            type="button"
            class="resa__annuler"
            [disabled]="enCours()"
            (click)="annuler.emit(r)"
          >
            <mat-icon>close</mat-icon>
            {{ enCours() ? 'Annulation…' : 'Annuler' }}
          </button>
        }
      </div>
    </article>
  `,
  styleUrl: './reservation-item.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReservationItem {
  protected readonly langue = inject(LangueService);
  readonly reservation = input.required<Reservation>();
  /** Annulation en cours pour cette ligne. */
  readonly enCours = input(false);
  readonly annuler = output<Reservation>();

  protected readonly statut = computed(() => STATUT_RESERVATION[this.reservation().statut]);
  protected readonly aide = computed(() => AIDE[this.reservation().statut] ?? null);
  protected readonly annulable = computed(() =>
    ['en_attente', 'prete'].includes(this.reservation().statut),
  );
}
