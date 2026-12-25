import { Directionality } from '@angular/cdk/bidi';
import { Injectable, effect, inject } from '@angular/core';
import { LangueService } from './langue.service';

/**
 * Sens de lecture des composants Material (tiroirs, menus, sélecteurs…).
 * Par défaut, CDK ne lit `dir` qu'une fois, au démarrage : ce fournisseur suit la langue choisie,
 * pour que le menu latéral passe à droite en arabe sans recharger la page.
 */
@Injectable()
export class DirectionLangue extends Directionality {
  private readonly langue = inject(LangueService);

  constructor() {
    super();
    effect(() => {
      const sens = this.langue.estArabe() ? 'rtl' : 'ltr';
      if (this.valueSignal() !== sens) {
        this.valueSignal.set(sens);
        this.change.emit(sens);
      }
    });
  }
}
