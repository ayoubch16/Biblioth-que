import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  AMENDE_PAR_JOUR,
  APP_NAME,
  DEVISE_SYMBOLE,
  DUREE_EMPRUNT_JOURS,
} from '../config/app.constants';
import { OutilIa } from './ia.model';
import {
  RESULTATS_MAX,
  categoriesDeLivres,
  outilsCatalogue,
  resumeLivre,
  tousLesLivres,
} from './outils-catalogue';

/**
 * Outils de l'assistant des visiteurs (non connectés) : catalogue public seulement.
 * Aucun outil ne donne accès à un compte, aux emprunts, réservations ou amendes.
 * Toutes les données viennent du backend (catalogue public).
 */
@Injectable({ providedIn: 'root' })
export class AssistantOutilsVisiteur {
  private readonly http = inject(HttpClient);

  readonly outils: OutilIa[] = [
    ...outilsCatalogue(this.http, () => categoriesDeLivres(this.http)),
    {
      nom: 'livres_en_vente',
      description:
        'Livres achetables en ligne (prix de vente et stock disponible), avec leur prix.',
      executer: async () =>
        (await tousLesLivres(this.http))
          .filter((l) => l.prix_vente !== null && l.stock_vente > 0)
          .slice(0, RESULTATS_MAX)
          .map((l) => ({ ...resumeLivre(l), prix_vente: l.prix_vente })),
    },
  ];

  /** Règles affichées dans les instructions de l'assistant visiteur. */
  static regles(): string {
    return [
      `Bibliothèque : ${APP_NAME}.`,
      `Durée d’un emprunt : ${DUREE_EMPRUNT_JOURS} jours.`,
      `Amende de retard : ${AMENDE_PAR_JOUR} ${DEVISE_SYMBOLE} par jour, à payer au comptoir.`,
      'Les emprunts et retours se font au comptoir de la bibliothèque.',
      'La réservation et la vente en ligne demandent un compte adhérent.',
      'Pages publiques : Catalogue (/catalogue), Connexion (/connexion), Inscription (/inscription).',
    ].join('\n');
  }
}
