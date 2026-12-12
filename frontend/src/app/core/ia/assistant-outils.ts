import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_PATHS, apiUrl } from '../api/api-endpoints';
import { sansGestionErreur } from '../api/http-context';
import { toHttpParams } from '../api/http-params';
import {
  AMENDE_PAR_JOUR,
  APP_NAME,
  DEVISE_SYMBOLE,
  DUREE_EMPRUNT_JOURS,
} from '../config/app.constants';
import { Amende, Categorie, Emprunt, Livre, Page, Reservation } from '../models';
import { OutilIa } from './ia.model';

/** Nombre maximal de livres renvoyés au modèle par recherche. */
const RESULTATS_MAX = 10;
/** Taille de page pour lire toutes les lignes de l'adhérent. */
const TOUT = 100;

/**
 * Outils de l'assistant des adhérents. Tous sont en lecture seule et passent
 * par l'API habituelle avec le jeton de l'adhérent connecté : l'assistant ne
 * voit que ce que l'adhérent peut voir, et ne peut rien modifier.
 */
@Injectable({ providedIn: 'root' })
export class AssistantOutils {
  private readonly http = inject(HttpClient);

  readonly outils: OutilIa[] = [
    {
      nom: 'chercher_livres',
      description:
        'Cherche des livres dans le catalogue de la bibliothèque (titre, ISBN ou nom d’auteur). ' +
        `Renvoie au plus ${RESULTATS_MAX} livres avec leur disponibilité.`,
      parametres: {
        type: 'OBJECT',
        properties: {
          recherche: {
            type: 'STRING',
            description: 'Mots à chercher. Vide pour tout le catalogue.',
          },
          categorie: { type: 'STRING', description: 'Nom exact d’une catégorie (optionnel).' },
          disponible_seulement: {
            type: 'BOOLEAN',
            description: 'true pour ne garder que les livres empruntables maintenant.',
          },
        },
      },
      executer: (args) => this.chercherLivres(args),
    },
    {
      nom: 'details_livre',
      description: 'Détails d’un livre du catalogue (description, éditeur, disponibilité).',
      parametres: {
        type: 'OBJECT',
        properties: { id_livre: { type: 'INTEGER', description: 'Identifiant du livre.' } },
        required: ['id_livre'],
      },
      executer: (args) => this.detailsLivre(Number(args['id_livre'])),
    },
    {
      nom: 'lister_categories',
      description: 'Liste des catégories du catalogue.',
      executer: () => this.categories().then((cs) => cs.map((c) => c.nom)),
    },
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

  private async chercherLivres(args: Record<string, unknown>) {
    const recherche = typeof args['recherche'] === 'string' ? args['recherche'].trim() : '';
    const nomCategorie = typeof args['categorie'] === 'string' ? args['categorie'].trim() : '';
    let idCategorie: number | undefined;
    if (nomCategorie) {
      const cat = (await this.categories()).find(
        (c) => c.nom.toLocaleLowerCase('fr') === nomCategorie.toLocaleLowerCase('fr'),
      );
      if (!cat) return { erreur: `Catégorie inconnue : ${nomCategorie}` };
      idCategorie = cat.id_categorie;
    }
    const page = await this.lire<Page<Livre>>(API_PATHS.livres.liste, {
      q: recherche || undefined,
      categorie: idCategorie,
      disponible: args['disponible_seulement'] === true ? true : undefined,
      size: RESULTATS_MAX,
    });
    return { total: page.total, livres: page.items.map(resumeLivre) };
  }

  private async detailsLivre(id: number) {
    if (!Number.isInteger(id)) return { erreur: 'id_livre invalide' };
    const livre = await this.lire<Livre>(API_PATHS.livres.detail.replace(':id', String(id)));
    return {
      ...resumeLivre(livre),
      isbn: livre.isbn,
      editeur: livre.editeur?.nom ?? null,
      description: livre.description?.slice(0, 600) ?? null,
      en_vente: livre.prix_vente !== null && livre.stock_vente > 0,
      prix_vente: livre.prix_vente,
    };
  }

  private async mesEmprunts(enCours: boolean) {
    const page = await this.lire<Page<Emprunt>>(API_PATHS.emprunts.moi, {
      en_cours: enCours || undefined,
      size: TOUT,
    });
    return page.items.map((e) => ({
      livre: e.livre.titre,
      date_emprunt: e.date_emprunt,
      date_retour_prevue: e.date_retour_prevue,
      rendu_le: e.date_retour_effective,
      en_retard: e.en_retard,
      jours_retard: e.jours_retard,
    }));
  }

  private async mesReservations() {
    const page = await this.lire<Page<Reservation>>(API_PATHS.reservations.moi, { size: TOUT });
    return page.items.map((r) => ({
      livre: r.livre.titre,
      date_reservation: r.date_reservation,
      statut: LIBELLES_RESERVATION[r.statut] ?? r.statut,
    }));
  }

  private async mesAmendes() {
    const page = await this.lire<Page<Amende>>(API_PATHS.amendes.moi, { size: TOUT });
    return page.items.map((a) => ({
      livre: a.emprunt.livre.titre,
      montant: `${a.montant} ${DEVISE_SYMBOLE}`,
      payee: a.payee,
    }));
  }

  private async categories(): Promise<Categorie[]> {
    const page = await this.lire<Page<Categorie>>(API_PATHS.categories.liste, { size: 1000 });
    return page.items;
  }

  /** GET sur l'API de la bibliothèque, sans snackbar en cas d'erreur (l'outil la renvoie au modèle). */
  private lire<T>(chemin: string, params?: object): Promise<T> {
    return firstValueFrom(
      this.http.get<T>(apiUrl(chemin), {
        params: toHttpParams(params),
        context: sansGestionErreur(),
      }),
    );
  }
}

const LIBELLES_RESERVATION: Record<string, string> = {
  en_attente: 'en attente',
  prete: 'mise de côté, à retirer au comptoir',
  annulee: 'annulée',
  honoree: 'honorée (livre emprunté)',
};

function resumeLivre(l: Livre) {
  return {
    id_livre: l.id_livre,
    titre: l.titre,
    auteurs: l.auteurs.map((a) => `${a.prenom} ${a.nom}`.trim()),
    categorie: l.categorie?.nom ?? null,
    annee: l.annee_publication,
    exemplaires_disponibles: l.nb_exemplaires_disponibles,
    exemplaires_total: l.quantite_totale,
  };
}
