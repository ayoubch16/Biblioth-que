import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { LangueService } from '../../../core/i18n/langue.service';
import { RouterLink } from '@angular/router';
import { Livre } from '../../../core/models';
import { AuteursPipe } from '../../pipes/auteurs.pipe';
import { PrixPipe } from '../../pipes/prix.pipe';
import { BookCover } from '../book-cover/book-cover';
import { StatusBadge } from '../status-badge/status-badge';

/**
 * Carte d'un livre (composant de présentation). Deux mises en page :
 * « carte » (grille) et « ligne » (liste). Toute la carte est un lien vers le détail.
 */
@Component({
  selector: 'app-book-card',
  imports: [RouterLink, BookCover, StatusBadge, AuteursPipe, PrixPipe],
  template: `
    <a class="card" [routerLink]="['/catalogue', livre().id_livre]" [attr.data-vue]="vue()">
      <app-book-cover
        class="card__cover"
        [titre]="langue.nom(livre().titre, livre().titre_ar)"
        [auteur]="livre().auteurs | auteurs"
        [idCategorie]="livre().id_categorie"
        [taille]="vue() === 'ligne' ? 'sm' : 'md'"
      />
      <div class="card__body">
        @if (livre().categorie; as cat) {
          <span class="card__categorie">{{ langue.nom(cat.nom, cat.nom_ar) }}</span>
        }
        <h3 class="card__titre">{{ langue.nom(livre().titre, livre().titre_ar) }}</h3>
        <p class="card__auteurs">{{ livre().auteurs | auteurs }}</p>
        @if (vue() === 'ligne' && livre().description) {
          <p class="card__description">{{ langue.nom(livre().description ?? '', livre().description_ar) }}</p>
        }
        <div class="card__meta">
          @if (livre().nb_exemplaires_disponibles === null) {
            <app-status-badge ton="neutral" icone="menu_book">
              {{ livre().quantite_totale }} ex.
            </app-status-badge>
          } @else if (disponible()) {
            <app-status-badge ton="success" icone="check_circle">
              {{ livre().nb_exemplaires_disponibles }} {{ langue.t('dispo.') }}
            </app-status-badge>
          } @else {
            <app-status-badge ton="info" icone="schedule">{{ langue.t('Emprunté') }}</app-status-badge>
          }
          @if (livre().prix_vente !== null) {
            <span class="card__prix">{{ livre().prix_vente | prix }}</span>
          }
        </div>
      </div>
    </a>
  `,
  styleUrl: './book-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookCard {
  protected readonly langue = inject(LangueService);
  readonly livre = input.required<Livre>();
  readonly vue = input<'carte' | 'ligne'>('carte');

  protected readonly disponible = computed(
    () => (this.livre().nb_exemplaires_disponibles ?? 0) > 0,
  );
}
