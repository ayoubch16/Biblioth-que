import { LangueService } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';

/** Données minimales pour afficher un avatar. */
export interface AvatarPersonne {
  prenom: string;
  nom: string;
  photo_profil?: string | null;
}

const NB_COULEURS = 6;

/**
 * Avatar rond (décoratif : il accompagne toujours le nom affiché ou un
 * contrôle déjà nommé, il est donc masqué aux lecteurs d'écran).
 *
 * Avatar rond : photo de profil si disponible, sinon initiales sur une
 * couleur stable déduite du nom (palette des catégories).
 */
@Component({
  selector: 'app-avatar',
  template: `
    @if (personne().photo_profil; as photo) {
      <img class="avatar" [src]="photo" alt="" [style.--taille.px]="taille()" />
    } @else {
      <span
        class="avatar avatar--initiales"
        aria-hidden="true"
        [style.--taille.px]="taille()"
        [style.background]="couleur()"
        >{{ initiales() }}</span
      >
    }
  `,
  styles: `
    :host {
      display: inline-flex;
    }
    .avatar {
      width: var(--taille);
      height: var(--taille);
      border-radius: 50%;
      object-fit: cover;
      flex: none;
    }
    .avatar--initiales {
      display: inline-grid;
      place-items: center;
      color: var(--bib-on-cover);
      font-size: calc(var(--taille) * 0.4);
      font-weight: var(--bib-weight-semibold);
      letter-spacing: 0.02em;
      user-select: none;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Avatar {
  protected readonly langue = inject(LangueService);
  readonly personne = input.required<AvatarPersonne>();
  /** Diamètre en pixels. */
  readonly taille = input(36);

  protected readonly nomComplet = computed(
    () => `${this.personne().prenom} ${this.personne().nom}`,
  );
  protected readonly initiales = computed(() =>
    `${this.personne().prenom.charAt(0)}${this.personne().nom.charAt(0)}`.toUpperCase(),
  );
  protected readonly couleur = computed(() => {
    const nom = this.nomComplet();
    let hash = 0;
    for (const c of nom) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
    return `var(--bib-cat-${(hash % NB_COULEURS) + 1})`;
  });
}
