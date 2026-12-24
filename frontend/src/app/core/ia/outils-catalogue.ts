import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_PATHS, apiUrl } from '../api/api-endpoints';
import { sansGestionErreur } from '../api/http-context';
import { toHttpParams } from '../api/http-params';
import { Categorie, Livre, Page } from '../models';
import { OutilIa } from './ia.model';

/** Nombre maximal de livres renvoyés au modèle par recherche. */
export const RESULTATS_MAX = 10;
/** Taille de page pour lire toutes les lignes d'une liste. */
export const TOUT = 100;

/**
 * GET sur l'API de la bibliothèque, sans snackbar en cas d'erreur :
 * l'outil renvoie l'erreur au modèle au lieu de l'afficher.
 */
export function lireApi<T>(http: HttpClient, chemin: string, params?: object): Promise<T> {
  return firstValueFrom(
    http.get<T>(apiUrl(chemin), { params: toHttpParams(params), context: sansGestionErreur() }),
  );
}

/**
 * Outils du catalogue, communs aux visiteurs et aux adhérents. Ils passent tous par
 * l'API publique (/livres) ; seules les catégories changent selon le rôle :
 * `categories` fournit la liste (référentiel pour un adhérent, liste déduite des livres
 * pour un visiteur).
 */
export function outilsCatalogue(
  http: HttpClient,
  categories: () => Promise<Categorie[]>,
): OutilIa[] {
  return [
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
      executer: (args) => chercherLivres(http, categories, args),
    },
    {
      nom: 'details_livre',
      description: 'Détails d’un livre du catalogue (description, éditeur, disponibilité).',
      parametres: {
        type: 'OBJECT',
        properties: { id_livre: { type: 'INTEGER', description: 'Identifiant du livre.' } },
        required: ['id_livre'],
      },
      executer: (args) => detailsLivre(http, Number(args['id_livre'])),
    },
    {
      nom: 'lister_categories',
      description: 'Liste des catégories (genres) du catalogue.',
      executer: () => categories().then((cs) => cs.map((c) => c.nom)),
    },
  ];
}

/** Tous les livres du catalogue public, page après page (plafonné pour rester léger). */
export async function tousLesLivres(http: HttpClient, plafond = 500): Promise<Livre[]> {
  const livres: Livre[] = [];
  for (let page = 1; livres.length < plafond; page++) {
    const liste = await lireApi<Page<Livre>>(http, API_PATHS.livres.liste, { page, size: TOUT });
    livres.push(...liste.items);
    if (liste.items.length < TOUT || page * TOUT >= liste.total) break;
  }
  return livres;
}

/**
 * Catégories déduites des livres du catalogue public : un visiteur n'a pas accès au
 * référentiel des catégories. Parcourt toutes les pages de /livres.
 */
export async function categoriesDeLivres(http: HttpClient): Promise<Categorie[]> {
  const trouvees = new Map<number, Categorie>();
  for (let page = 1; ; page++) {
    const liste = await lireApi<Page<Livre>>(http, API_PATHS.livres.liste, {
      page,
      size: TOUT,
    });
    for (const livre of liste.items) {
      if (livre.categorie) trouvees.set(livre.categorie.id_categorie, livre.categorie);
    }
    if (liste.items.length < TOUT || page * TOUT >= liste.total) break;
  }
  return [...trouvees.values()].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
}

async function chercherLivres(
  http: HttpClient,
  categories: () => Promise<Categorie[]>,
  args: Record<string, unknown>,
) {
  const recherche = typeof args['recherche'] === 'string' ? args['recherche'].trim() : '';
  const nomCategorie = typeof args['categorie'] === 'string' ? args['categorie'].trim() : '';
  let idCategorie: number | undefined;
  if (nomCategorie) {
    const cat = (await categories()).find(
      (c) => c.nom.toLocaleLowerCase('fr') === nomCategorie.toLocaleLowerCase('fr'),
    );
    if (!cat) return { erreur: `Catégorie inconnue : ${nomCategorie}` };
    idCategorie = cat.id_categorie;
  }
  const page = await lireApi<Page<Livre>>(http, API_PATHS.livres.liste, {
    q: recherche || undefined,
    categorie: idCategorie,
    disponible: args['disponible_seulement'] === true ? true : undefined,
    size: RESULTATS_MAX,
  });
  return { total: page.total, livres: page.items.map(resumeLivre) };
}

async function detailsLivre(http: HttpClient, id: number) {
  if (!Number.isInteger(id)) return { erreur: 'id_livre invalide' };
  const livre = await lireApi<Livre>(http, API_PATHS.livres.detail.replace(':id', String(id)));
  return {
    ...resumeLivre(livre),
    isbn: livre.isbn,
    editeur: livre.editeur?.nom ?? null,
    description: livre.description?.slice(0, 600) ?? null,
    en_vente: livre.prix_vente !== null && livre.stock_vente > 0,
    prix_vente: livre.prix_vente,
  };
}

/** Champs d'un livre transmis au modèle (jamais d'identifiant d'adhérent ni de donnée privée). */
export function resumeLivre(l: Livre) {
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
