import { LangueService, traduire } from '../../../core/i18n/langue.service';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { rxResource, takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MatChip, MatChipRemove, MatChipSet } from '@angular/material/chips';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatOption, MatSelect } from '@angular/material/select';
import { Params, Router } from '@angular/router';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import { LivreFiltres } from '../../../core/models';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import { LivreService } from '../../../core/services/livre.service';
import { AuteurService, CategorieService } from '../../../core/services/referentiels.service';
import { BookCard } from '../../../shared/components/book-card/book-card';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { BookCardSkeleton } from '../../../shared/components/skeleton/skeleton';
import { CatalogueFilters, FiltresCatalogue } from '../components/catalogue-filters';

type Vue = 'carte' | 'ligne';
const CLE_VUE = 'bib.catalogue.vue';
const TAILLES_PAGE = [12, 24, 48];

const TRIS = [
  { valeur: 'titre', libelle: 'Titre (A → Z)' },
  { valeur: '-titre', libelle: 'Titre (Z → A)' },
  { valeur: '-annee_publication', libelle: 'Plus récents' },
  { valeur: 'annee_publication', libelle: 'Plus anciens' },
  { valeur: 'prix_vente', libelle: 'Prix croissant' },
  { valeur: '-nb_exemplaires_disponibles', libelle: 'Plus disponibles' },
] as const;

const entier = (v: string | undefined) => {
  const n = Number(v);
  return v && Number.isInteger(n) ? n : null;
};

function lireVue(): Vue {
  try {
    return localStorage.getItem(CLE_VUE) === 'ligne' ? 'ligne' : 'carte';
  } catch {
    return 'carte';
  }
}

/**
 * Catalogue public (OPAC). L'état (recherche, filtres, tri, page) vit dans
 * l'URL : il est partageable et le bouton « Précédent » fonctionne.
 * Les paramètres d'URL arrivent en input() grâce à withComponentInputBinding.
 */
@Component({
  selector: 'app-catalogue-page',
  imports: [
    ReactiveFormsModule,
    CatalogueFilters,
    BookCard,
    BookCardSkeleton,
    EmptyState,
    MatButton,
    MatIconButton,
    MatIcon,
    MatButtonToggleGroup,
    MatButtonToggle,
    MatChipSet,
    MatChip,
    MatChipRemove,
    MatFormField,
    MatLabel,
    MatSelect,
    MatOption,
    MatPaginator,
  ],
  templateUrl: './catalogue-page.html',
  styleUrl: './catalogue-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CataloguePage {
  protected readonly langue = inject(LangueService);
  private readonly router = inject(Router);
  private readonly livreService = inject(LivreService);
  private readonly auth = inject(AuthService);
  /** Le vrai backend ne montre les exemplaires qu'aux comptes connectés. */
  protected readonly disponibiliteConnue = computed(
    () => environment.useMock || this.auth.estConnecte(),
  );

  // --- Paramètres d'URL -------------------------------------------------------
  readonly q = input<string>();
  readonly categorie = input<string>();
  readonly auteur = input<string>();
  readonly disponible = input<string>();
  readonly en_vente = input<string>();
  readonly tri = input<string>();
  readonly page = input<string>();
  readonly size = input<string>();

  // --- Référentiels (en cache) ----------------------------------------------------
  protected readonly categories = toSignal(inject(CategorieService).all$, { initialValue: [] });
  protected readonly auteurs = toSignal(inject(AuteurService).all$, { initialValue: [] });

  // --- État dérivé --------------------------------------------------------------
  protected readonly filtres = computed<FiltresCatalogue>(() => ({
    categorie: entier(this.categorie()),
    auteur: entier(this.auteur()),
    disponible: this.disponible() === 'true',
    en_vente: this.en_vente() === 'true',
  }));

  private readonly requete = computed<LivreFiltres>(() => {
    const f = this.filtres();
    return {
      q: this.q()?.trim() || undefined,
      categorie: f.categorie ?? undefined,
      auteur: f.auteur ?? undefined,
      disponible: f.disponible || undefined,
      en_vente: f.en_vente || undefined,
      tri: this.triCourant(),
      page: entier(this.page()) ?? 1,
      size: this.taillePage(),
    };
  });

  /** Résultats : rxResource annule la requête précédente si les filtres changent (switchMap). */
  protected readonly resultats = rxResource({
    params: () => this.requete(),
    stream: ({ params }) => this.livreService.list(params),
  });

  protected readonly triCourant = computed(() => this.tri() ?? 'titre');
  protected readonly taillePage = computed(() => {
    const s = entier(this.size());
    return s && TAILLES_PAGE.includes(s) ? s : TAILLES_PAGE[0];
  });

  /** Chips des filtres actifs (avec leur paramètre d'URL pour les retirer). */
  protected readonly chipsActifs = computed(() => {
    const f = this.filtres();
    const chips: { cle: string; libelle: string }[] = [];
    const q = this.q()?.trim();
    if (q) chips.push({ cle: 'q', libelle: `« ${q} »` });
    const cat = this.categories().find((c) => c.id_categorie === f.categorie);
    if (cat) chips.push({ cle: 'categorie', libelle: cat.nom });
    const aut = this.auteurs().find((a) => a.id_auteur === f.auteur);
    if (aut) chips.push({ cle: 'auteur', libelle: `${aut.prenom} ${aut.nom}` });
    if (f.disponible) chips.push({ cle: 'disponible', libelle: traduire('Disponible') });
    if (f.en_vente) chips.push({ cle: 'en_vente', libelle: 'En vente' });
    return chips;
  });

  protected readonly vue = signal<Vue>(lireVue());
  protected readonly filtresOuverts = signal(false);
  protected readonly tris = TRIS;
  protected readonly taillesPage = TAILLES_PAGE;

  /** Champ de recherche : synchronisé avec ?q= et répercuté dans l'URL après 300 ms. */
  protected readonly recherche = new FormControl('', { nonNullable: true });

  constructor() {
    effect(() => {
      const q = this.q() ?? '';
      if (q !== this.recherche.value) this.recherche.setValue(q, { emitEvent: false });
    });

    this.recherche.valueChanges
      .pipe(
        map((v) => v.trim()),
        debounceTime(300),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((q) => this.naviguer({ q: q || null }, true));

    effect(() => {
      try {
        localStorage.setItem(CLE_VUE, this.vue());
      } catch {
        // préférence non mémorisée
      }
    });
  }

  // --- Actions ------------------------------------------------------------------
  protected changerFiltres(changement: Partial<FiltresCatalogue>): void {
    const params: Params = {};
    for (const [cle, valeur] of Object.entries(changement)) {
      // false / null → paramètre retiré de l'URL
      params[cle] = valeur === false || valeur === null ? null : String(valeur);
    }
    this.naviguer(params);
  }

  protected retirer(cle: string): void {
    this.naviguer({ [cle]: null });
  }

  protected reinitialiser(): void {
    void this.router.navigate([], { queryParams: { tri: this.tri() ?? null } });
  }

  protected changerTri(tri: string): void {
    this.naviguer({ tri: tri === 'titre' ? null : tri });
  }

  protected changerPage(e: PageEvent): void {
    this.naviguer(
      {
        page: e.pageIndex > 0 ? e.pageIndex + 1 : null,
        size: e.pageSize === TAILLES_PAGE[0] ? null : e.pageSize,
      },
      false,
      false,
    );
  }

  /**
   * Met à jour l'URL. Tout changement de filtre ramène à la page 1.
   * @param remplacer true pour la frappe au clavier (pas d'entrée d'historique par lettre)
   */
  private naviguer(params: Params, remplacer = false, resetPage = true): void {
    void this.router.navigate([], {
      queryParams: resetPage ? { ...params, page: null } : params,
      queryParamsHandling: 'merge',
      replaceUrl: remplacer,
    });
  }
}
