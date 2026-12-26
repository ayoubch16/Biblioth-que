import { LangueService } from '../../../core/i18n/langue.service';
import { TitreLivrePipe } from '../../../shared/pipes/titre-livre.pipe';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatButtonToggle, MatButtonToggleGroup } from '@angular/material/button-toggle';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { Observable, filter, finalize, switchMap } from 'rxjs';
import { LignePanier, TypeAction, ValidationPanier } from '../../../core/models';
import { NotificationService } from '../../../core/services/notification.service';
import { PanierService } from '../../../core/services/panier.service';
import { BookCover } from '../../../shared/components/book-cover/book-cover';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { ListSkeleton } from '../../../shared/components/skeleton/list-skeleton';
import { AuteursPipe } from '../../../shared/pipes/auteurs.pipe';
import { PrixPipe, formatPrix } from '../../../shared/pipes/prix.pipe';
import { ConfirmService } from '../../../shared/services/confirm.service';
import { pluriel } from '../../../shared/utils/dates';

/**
 * Panier : lignes « achat » (quantité modifiable, limitée au stock) et
 * « réservation » (quantité 1). La validation crée la commande et les réservations.
 */
@Component({
  selector: 'app-panier-page',
  imports: [TitreLivrePipe, 
    RouterLink,
    MatButton,
    MatIconButton,
    MatIcon,
    MatTooltip,
    MatButtonToggleGroup,
    MatButtonToggle,
    BookCover,
    EmptyState,
    ListSkeleton,
    AuteursPipe,
    PrixPipe,
  ],
  templateUrl: './panier-page.html',
  styleUrl: './panier-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanierPage {
  protected readonly langue = inject(LangueService);
  private readonly service = inject(PanierService);
  private readonly confirm = inject(ConfirmService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  /** Chargement initial ; ensuite l'état vit dans le signal partagé du PanierService. */
  protected readonly chargement = rxResource({ stream: () => this.service.charger() });
  protected readonly panier = this.service.panier;

  protected readonly lignes = computed(() => this.panier()?.lignes ?? []);
  protected readonly achats = computed(() =>
    this.lignes().filter((l) => l.type_action === 'achat'),
  );
  protected readonly nbArticlesAchat = computed(() =>
    this.achats().reduce((s, l) => s + l.quantite, 0),
  );
  protected readonly nbReservations = computed(
    () => this.lignes().filter((l) => l.type_action === 'reservation').length,
  );

  /** id_livre de la ligne en cours de modification (désactive ses contrôles). */
  protected readonly ligneEnCours = signal<number | null>(null);
  protected readonly validation = signal(false);
  /** Résultat de la validation (écran de confirmation). */
  protected readonly resultat = signal<ValidationPanier | null>(null);

  protected readonly pluriel = pluriel;

  protected changerType(l: LignePanier, type: TypeAction): void {
    this.modifierLigne(l.id_livre, this.service.modifier(l.id_livre, { type_action: type }));
  }

  protected changerQuantite(l: LignePanier, delta: number): void {
    const quantite = l.quantite + delta;
    if (quantite < 1) return;
    this.modifierLigne(l.id_livre, this.service.modifier(l.id_livre, { quantite }));
  }

  protected retirer(l: LignePanier): void {
    this.confirm
      .confirmer({
        titre: 'Retirer du panier ?',
        message: `« ${l.livre.titre} » sera retiré de votre panier.`,
        confirmer: 'Retirer',
        danger: true,
      })
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.modifierLigne(l.id_livre, this.service.retirer(l.id_livre)));
  }

  protected valider(): void {
    const total = this.panier()?.total ?? 0;
    const morceaux = [
      this.nbArticlesAchat() > 0
        ? `• une commande de ${pluriel(this.nbArticlesAchat(), 'livre')} (${formatPrix(total)}, à régler au retrait)`
        : '',
      this.nbReservations() > 0 ? `• ${pluriel(this.nbReservations(), 'réservation')}` : '',
    ].filter(Boolean);

    this.confirm
      .confirmer({
        titre: 'Valider le panier ?',
        message: `Vous allez créer :\n${morceaux.join('\n')}`,
        confirmer: 'Valider',
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.validation.set(true);
          return this.service.valider().pipe(finalize(() => this.validation.set(false)));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (res) => {
          this.resultat.set(res);
          this.notifications.succes('Panier validé !');
        },
        error: () => undefined, // stock insuffisant, réservation existante… : snackbar globale
      });
  }

  /** Après validation : recharge le nouveau panier (vide). */
  protected nouveauPanier(): void {
    this.resultat.set(null);
    this.chargement.reload();
  }

  private modifierLigne(idLivre: number, requete: Observable<unknown>): void {
    this.ligneEnCours.set(idLivre);
    requete
      .pipe(
        finalize(() => this.ligneEnCours.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({ error: () => undefined });
  }
}
