import { DOCUMENT } from '@angular/common';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { DICTIONNAIRE_AR as DICTIONNAIRE_AR_BASE } from './dictionnaire-ar';
import { DICTIONNAIRE_AR_ECRANS } from './dictionnaire-ar-ecrans';
import { DICTIONNAIRE_AR_MESSAGES } from './dictionnaire-ar-messages';

const DICTIONNAIRE_AR: Record<string, string> = {
  ...DICTIONNAIRE_AR_BASE,
  ...DICTIONNAIRE_AR_ECRANS,
  ...DICTIONNAIRE_AR_MESSAGES,
};

export type Langue = 'fr' | 'ar';

/** Langues proposées dans le sélecteur (drapeau = pays associé à la langue affichée). */
export const LANGUES: readonly { code: Langue; libelle: string; drapeau: 'ma' | 'fr' }[] = [
  { code: 'fr', libelle: 'Français', drapeau: 'fr' },
  { code: 'ar', libelle: 'العربية', drapeau: 'ma' },
];

const CLE_STOCKAGE = 'exlibris.langue';

function langueMemorisee(): Langue {
  try {
    return localStorage.getItem(CLE_STOCKAGE) === 'ar' ? 'ar' : 'fr';
  } catch {
    return 'fr';
  }
}

/**
 * Langue courante, partagée par toute l'application. Elle vit au niveau du module pour que
 * `traduire()` fonctionne aussi hors injection (services, messages d'erreur, helpers).
 */
const etatLangue = signal<Langue>(langueMemorisee());

/**
 * Traduit un texte français pour la langue affichée. Sans traduction, le texte français est renvoyé.
 * Lit le signal : appelé dans un template ou un computed, la vue se met à jour au changement de langue.
 */
export function traduire(francais: string): string {
  return etatLangue() === 'ar' ? (DICTIONNAIRE_AR[francais] ?? francais) : francais;
}

/** Texte avec valeurs hors template : « {cle} » est remplacé par la valeur fournie. */
export function traduireAvec(francais: string, valeurs: Record<string, string | number>): string {
  return traduire(francais).replace(/\{(\w+)\}/g, (_, cle: string) => String(valeurs[cle] ?? ''));
}

/** Langue courante (lit le signal). */
export const langueCourante = (): Langue => etatLangue();

/**
 * Langue de l'interface. Le français est la langue source : `t()` reçoit le texte français
 * et renvoie sa traduction arabe. Les noms saisis dans les deux langues (livres, auteurs…)
 * passent par `nom()`. Au changement, la page reçoit `lang` et `dir` (RTL pour l'arabe).
 */
@Injectable({ providedIn: 'root' })
export class LangueService {
  private readonly doc = inject(DOCUMENT);

  readonly langue = etatLangue;
  readonly estArabe = computed(() => this.langue() === 'ar');

  constructor() {
    // Service unique : il relit la langue mémorisée à sa création (évite un état hérité entre instances).
    etatLangue.set(langueMemorisee());
    effect(() => {
      const langue = this.langue();
      this.doc.documentElement.lang = langue;
      this.doc.documentElement.dir = langue === 'ar' ? 'rtl' : 'ltr';
      try {
        localStorage.setItem(CLE_STOCKAGE, langue);
      } catch {
        // Stockage indisponible (navigation privée) : la langue reste valable pour la session.
      }
    });
  }

  choisir(langue: Langue): void {
    etatLangue.set(langue);
  }

  /** Texte d'interface : la clé est le texte français. */
  t(francais: string): string {
    return traduire(francais);
  }

  /** Texte avec valeurs : « {total} » est remplacé. La clé est le texte français (avec les mêmes marqueurs). */
  f(francais: string, valeurs: Record<string, string | number>): string {
    return traduire(francais).replace(/\{(\w+)\}/g, (_, cle: string) => String(valeurs[cle] ?? ''));
  }

  /** Nom ou titre saisi en français et en arabe : renvoie la version de la langue affichée. */
  nom(francais: string, arabe: string | null | undefined): string {
    return this.estArabe() && arabe ? arabe : francais;
  }
}
