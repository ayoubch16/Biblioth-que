import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_PATHS } from '../api/api-endpoints';
import {
  AMENDE_PAR_JOUR,
  APP_NAME,
  DEVISE_SYMBOLE,
  DUREE_EMPRUNT_JOURS,
} from '../config/app.constants';
import { traduire } from '../i18n/langue.service';
import { titreDuLivre } from '../../shared/pipes/titre-livre.pipe';
import { Amende, Categorie, Emprunt, Page, Reservation } from '../models';
import { OutilIa } from './ia.model';
import { TOUT, lireApi, outilsCatalogue } from './outils-catalogue';

/**
 * Outils de l'assistant des adhérents. Tous sont en lecture seule et passent
 * par l'API habituelle avec le jeton de l'adhérent connecté : l'assistant ne
 * voit que ce que l'adhérent peut voir, et ne peut rien modifier.
 */
@Injectable({ providedIn: 'root' })
export class AssistantOutils {
  private readonly http = inject(HttpClient);

  readonly outils: OutilIa[] = [
    ...outilsCatalogue(this.http, () => this.categories()),
    {
      nom: 'mes_emprunts',
      description:
        'Emprunts de l’adhérent connecté : dates d’emprunt et de retour prévue, retards.',
      parametres: {
        type: 'OBJECT',
        properties: {
          en_cours_seulement: {
            type: 'BOOLEAN',
            description: 'true pour ne garder que les livres pas encore rendus.',
          },
        },
      },
      executer: (args) => this.mesEmprunts(args['en_cours_seulement'] === true),
    },
    {
      nom: 'mes_reservations',
      description: 'Réservations de l’adhérent connecté et leur statut.',
      executer: () => this.mesReservations(),
    },
    {
      nom: 'mes_amendes',
      description: 'Amendes de retard de l’adhérent connecté (payées ou non).',
      executer: () => this.mesAmendes(),
    },
  ];

  /** Règles affichées dans les instructions de l'assistant. */
  static regles(): string {
    return [
      `Bibliothèque : ${APP_NAME}.`,
      `Durée d’un emprunt : ${DUREE_EMPRUNT_JOURS} jours.`,
      `Amende de retard : ${AMENDE_PAR_JOUR} ${DEVISE_SYMBOLE} par jour, à payer au comptoir.`,
      'Un livre se réserve depuis sa page dans le catalogue (bouton « Réserver ») ; ' +
        'la bibliothèque le met de côté puis prévient l’adhérent.',
      'Les emprunts et retours se font au comptoir de la bibliothèque.',
      'Certains livres sont aussi en vente : on les ajoute au panier puis on valide la commande.',
      'Pages de l’espace adhérent : Mes emprunts, Mes réservations, Mes amendes, Mes commandes, Mon profil.',
    ].join('\n');
  }

  private async mesEmprunts(enCours: boolean) {
    const page = await lireApi<Page<Emprunt>>(this.http, API_PATHS.emprunts.moi, {
      en_cours: enCours || undefined,
      size: TOUT,
    });
    return page.items.map((e) => ({
      livre: titreDuLivre(e.livre),
      date_emprunt: e.date_emprunt,
      date_retour_prevue: e.date_retour_prevue,
      rendu_le: e.date_retour_effective,
      en_retard: e.en_retard,
      jours_retard: e.jours_retard,
    }));
  }

  private async mesReservations() {
    const page = await lireApi<Page<Reservation>>(this.http, API_PATHS.reservations.moi, {
      size: TOUT,
    });
    return page.items.map((r) => ({
      livre: titreDuLivre(r.livre),
      date_reservation: r.date_reservation,
      statut: LIBELLES_RESERVATION[r.statut] ? traduire(LIBELLES_RESERVATION[r.statut]) : r.statut,
    }));
  }

  private async mesAmendes() {
    const page = await lireApi<Page<Amende>>(this.http, API_PATHS.amendes.moi, { size: TOUT });
    return page.items.map((a) => ({
      livre: titreDuLivre(a.emprunt.livre),
      montant: `${a.montant} ${traduire(DEVISE_SYMBOLE)}`,
      payee: a.payee,
    }));
  }

  private async categories(): Promise<Categorie[]> {
    const page = await lireApi<Page<Categorie>>(this.http, API_PATHS.categories.liste, {
      size: 1000,
    });
    return page.items;
  }
}

const LIBELLES_RESERVATION: Record<string, string> = {
  en_attente: 'en attente',
  prete: 'mise de côté, à retirer au comptoir',
  annulee: 'annulée',
  honoree: 'honorée (livre emprunté)',
};
