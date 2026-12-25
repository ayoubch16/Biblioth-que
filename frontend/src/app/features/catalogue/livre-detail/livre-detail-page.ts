import { LangueService } from '../../../core/i18n/langue.service';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { Observable, finalize, tap } from 'rxjs';
import { statutErreur } from '../../../core/api/api-error';
import { APP_NAME } from '../../../core/config/app.constants';
import { AuthService } from '../../../core/services/auth.service';
import { LivreService } from '../../../core/services/livre.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PanierService } from '../../../core/services/panier.service';
import { ReservationService } from '../../../core/services/reservation.service';
import { BookCover } from '../../../shared/components/book-cover/book-cover';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { Skeleton } from '../../../shared/components/skeleton/skeleton';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { AuteursPipe } from '../../../shared/pipes/auteurs.pipe';
import { PrixPipe } from '../../../shared/pipes/prix.pipe';
import { Recommandations } from '../components/recommandations';

type Action = 'reserver' | 'panier';

/** Fiche détaillée d'un livre (route /catalogue/:id). */
@Component({
  selector: 'app-livre-detail-page',
  imports: [
    RouterLink,
    MatButton,
    MatIcon,
    BookCover,
    StatusBadge,
    EmptyState,
    Skeleton,
    Recommandations,
    AuteursPipe,
    PrixPipe,
  ],
  templateUrl: './livre-detail-page.html',
  styleUrl: './livre-detail-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LivreDetailPage {
  protected readonly langue = inject(LangueService);
  private readonly livres = inject(LivreService);
  private readonly reservations = inject(ReservationService);
  private readonly panier = inject(PanierService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly auth = inject(AuthService);

  /** Paramètre de route :id. */
  readonly id = input.required({ transform: numberAttribute });

  protected readonly livre = rxResource({
    params: () => this.id(),
    stream: ({ params }) =>
      this.livres.get(params).pipe(tap((l) => this.title.setTitle(`${l.titre} · ${APP_NAME}`))),
  });

  protected readonly introuvable = computed(() => statutErreur(this.livre.error()) === 404);

  /** Action en cours (désactive les boutons). */
  protected readonly enCours = signal<Action | null>(null);

  protected reserver(idLivre: number): void {
    if (!this.verifierConnexion()) return;
    this.executer('reserver', this.reservations.reserver(idLivre), () =>
      this.notifications.succes(
        'Réservation enregistrée. Vous serez prévenu dès qu’elle sera prête.',
      ),
    );
  }

  protected ajouterAuPanier(idLivre: number): void {
    if (!this.verifierConnexion()) return;
    this.executer(
      'panier',
      this.panier.ajouter({ id_livre: idLivre, type_action: 'achat', quantite: 1 }),
      () => this.notifications.succes('Livre ajouté à votre panier.'),
    );
  }

  /** Visiteur anonyme : redirection vers la connexion avec retour sur cette fiche. */
  private verifierConnexion(): boolean {
    if (this.auth.estConnecte()) return true;
    void this.router.navigate(['/connexion'], { queryParams: { returnUrl: this.router.url } });
    return false;
  }

  /** Les erreurs (409 déjà réservé, stock insuffisant…) sont affichées par l'errorInterceptor. */
  private executer(action: Action, requete: Observable<unknown>, succes: () => void): void {
    this.enCours.set(action);
    requete
      .pipe(
        finalize(() => this.enCours.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({ next: succes, error: () => undefined });
  }
}
