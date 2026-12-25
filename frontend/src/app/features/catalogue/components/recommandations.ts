import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { LivreService } from '../../../core/services/livre.service';
import { BookShelf } from '../../../shared/components/book-shelf/book-shelf';

/** Section « Vous aimerez aussi » d'un livre (chargée en @defer par la page détail). */
@Component({
  selector: 'app-recommandations',
  imports: [BookShelf],
  template: `
    @if (!recos.error() && (recos.isLoading() || (recos.value()?.length ?? 0) > 0)) {
      <section aria-labelledby="titre-recos">
        <div class="bib-section-head">
          <h2 id="titre-recos">{{ langue.t('Vous aimerez aussi') }}</h2>
        </div>
        <app-book-shelf
          [libelle]="langue.t('Recommandations')"
          [livres]="recos.value() ?? []"
          [chargement]="recos.isLoading()"
        />
      </section>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Recommandations {
  protected readonly langue = inject(LangueService);
  private readonly livres = inject(LivreService);
  readonly livreId = input.required<number>();

  protected readonly recos = rxResource({
    params: () => this.livreId(),
    stream: ({ params }) => this.livres.recommandations(params),
  });
}
