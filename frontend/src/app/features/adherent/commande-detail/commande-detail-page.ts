import { LangueService } from '../../../core/i18n/langue.service';
import { TitreLivrePipe } from '../../../shared/pipes/titre-livre.pipe';
import { DateLanguePipe } from '../../../shared/pipes/date-langue.pipe';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { statutErreur } from '../../../core/api/api-error';
import { StatutCommande } from '../../../core/models';
import { CommandeService } from '../../../core/services/commande.service';
import { BookCover } from '../../../shared/components/book-cover/book-cover';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ListSkeleton } from '../../../shared/components/skeleton/list-skeleton';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { AuteursPipe } from '../../../shared/pipes/auteurs.pipe';
import { PrixPipe } from '../../../shared/pipes/prix.pipe';
import { STATUT_COMMANDE } from '../../../shared/utils/statuts';

/** Étapes du suivi, dans l'ordre (une commande annulée sort du parcours). */
const ETAPES: StatutCommande[] = ['en_attente', 'payee', 'expediee', 'livree'];

/** Détail d'une commande : suivi par étapes, lignes (prix au moment de l'achat), total. */
@Component({
  selector: 'app-commande-detail-page',
  imports: [TitreLivrePipe, 
    RouterLink,
    DateLanguePipe,
    MatButton,
    MatIcon,
    BookCover,
    StatusBadge,
    EmptyState,
    ListSkeleton,
    AuteursPipe,
    PrixPipe,
  ],
  templateUrl: './commande-detail-page.html',
  styleUrl: './commande-detail-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommandeDetailPage {
  protected readonly langue = inject(LangueService);
  private readonly service = inject(CommandeService);
  readonly id = input.required({ transform: numberAttribute });

  protected readonly commande = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.service.get(params),
  });

  protected readonly introuvable = computed(() => {
    const s = statutErreur(this.commande.error());
    return s === 404 || s === 403;
  });

  /** Étapes avec leur état (faite / en cours / à venir). */
  protected readonly suivi = computed(() => {
    if (!this.commande.hasValue()) return [];
    const statut = this.commande.value().statut;
    const courant = ETAPES.indexOf(statut);
    const terminee = statut === 'livree'; // dernière étape atteinte : tout est fait
    return ETAPES.map((etape, i) => ({
      etape,
      info: STATUT_COMMANDE[etape],
      etat: i < courant || terminee ? 'faite' : i === courant ? 'courante' : 'a-venir',
    }));
  });

  protected readonly statuts = STATUT_COMMANDE;
}
