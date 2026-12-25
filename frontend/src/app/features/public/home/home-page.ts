import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { LivreService } from '../../../core/services/livre.service';
import { CategorieService } from '../../../core/services/referentiels.service';
import { BookShelf } from '../../../shared/components/book-shelf/book-shelf';
import { Skeleton } from '../../../shared/components/skeleton/skeleton';
import { couleurCategorie, iconeCategorie } from '../../../shared/utils/categorie';

const NB_NOUVEAUTES = 6;

/** Accueil : recherche rapide, nouveautés, catégories, services. */
@Component({
  selector: 'app-home-page',
  imports: [ReactiveFormsModule, RouterLink, MatButton, MatIcon, BookShelf, Skeleton],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage {
  protected readonly langue = inject(LangueService);
  private readonly router = inject(Router);
  private readonly livres = inject(LivreService);

  protected readonly recherche = new FormControl('', { nonNullable: true });

  /** Derniers livres parus (tri par année de publication décroissante). */
  protected readonly nouveautes = rxResource({
    stream: () =>
      this.livres
        .list({ tri: '-annee_publication', size: NB_NOUVEAUTES })
        .pipe(map((page) => page.items)),
  });

  /** Catégories (référentiel en cache), enrichies de leur couleur et icône. */
  protected readonly categories = toSignal(
    inject(CategorieService).all$.pipe(
      map((cats) =>
        cats.map((c) => ({
          ...c,
          couleur: couleurCategorie(c.id_categorie),
          icone: iconeCategorie(c.nom),
        })),
      ),
    ),
  );

  protected readonly piliers = [
    {
      icon: 'menu_book',
      titre: 'Catalogue',
      texte: 'Explorez les ouvrages par titre, auteur ou catégorie et voyez leur disponibilité.',
      lien: '/catalogue',
      params: {},
    },
    {
      icon: 'swap_horiz',
      titre: 'Prêts & réservations',
      texte: 'Empruntez jusqu’à 28 jours et réservez les livres déjà empruntés.',
      lien: '/catalogue',
      params: { disponible: 'true' },
    },
    {
      icon: 'shopping_bag',
      titre: 'Boutique',
      texte: 'Achetez vos coups de cœur directement depuis la bibliothèque.',
      lien: '/catalogue',
      params: { en_vente: 'true' },
    },
  ] as const;

  /**
   * Redirige vers le catalogue avec la recherche saisie.
   * (submit natif : le formulaire n'a pas de FormGroup, donc pas de ngSubmit.)
   */
  protected rechercher(event: Event): void {
    event.preventDefault();
    const q = this.recherche.value.trim();
    void this.router.navigate(['/catalogue'], { queryParams: q ? { q } : {} });
  }
}
