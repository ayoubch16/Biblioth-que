import { LangueService } from '../../../core/i18n/langue.service';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatBadge } from '@angular/material/badge';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { PanierService } from '../../../core/services/panier.service';

/** Accès au panier avec badge du nombre d'articles (adhérents). */
@Component({
  selector: 'app-cart-button',
  imports: [MatIconButton, MatIcon, MatBadge, MatTooltip, RouterLink],
  template: `
    <a
      mat-icon-button
      routerLink="/espace/panier"
      [matTooltip]="langue.t('Panier')"
      [attr.aria-label]="libelle()"
      [matBadge]="panier.nbArticles()"
      [matBadgeHidden]="panier.nbArticles() === 0"
    >
      <mat-icon>shopping_bag</mat-icon>
    </a>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartButton implements OnInit {
  protected readonly langue = inject(LangueService);
  protected readonly panier = inject(PanierService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly libelle = computed(() => {
    const n = this.panier.nbArticles();
    return n === 0 ? 'Panier vide' : `Panier : ${n} article${n > 1 ? 's' : ''}`;
  });

  ngOnInit(): void {
    // Charge le panier une seule fois ; ensuite le signal partagé est tenu à jour.
    if (this.panier.panier() === null) {
      this.panier.charger().pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
    }
  }
}
