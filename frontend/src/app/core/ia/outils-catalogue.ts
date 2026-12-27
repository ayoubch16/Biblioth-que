import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_PATHS, apiUrl } from '../api/api-endpoints';
import { sansGestionErreur } from '../api/http-context';
import { toHttpParams } from '../api/http-params';
import { langueCourante, traduire } from '../i18n/langue.service';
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
          categorie: {
            type: 'STRING',
            description:
              'Nom d’une catégorie (genre), en français ou en arabe, tel que l’utilisateur le dit (optionnel). ' +
              'Si le nom n’est pas connu, appelle lister_categories.',
          },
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
      executer: () =>
        categories().then((cs) =>
          cs.map((c) => (langueCourante() === 'ar' && c.nom_ar ? c.nom_ar : c.nom)),
        ),
    },
    {
      nom: 'chercher_auteur_ou_editeur',
      description:
        'Cherche un auteur ou un éditeur par son nom (en français ou en arabe) et renvoie ses livres du catalogue. ' +
        'Si rien ne correspond, le champ trouve vaut false : dis à l’utilisateur que ce nom n’existe pas dans la bibliothèque.',
      parametres: {
        type: 'OBJECT',
        properties: {
          nom: { type: 'STRING', description: 'Nom ou prénom de l’auteur, ou nom de l’éditeur.' },
        },
        required: ['nom'],
      },
      executer: (args) => chercherAuteurOuEditeur(http, args),
    },
  ];
}

/** Minuscules sans accents, pour comparer des noms saisis à la main. */
function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/**
 * Auteurs et éditeurs dont le nom contient la saisie (français ou arabe), avec leurs livres
 * du catalogue public. Les noms et titres sont donnés dans la langue de l’application.
 */
async function chercherAuteurOuEditeur(http: HttpClient, args: Record<string, unknown>) {
  const saisie = typeof args['nom'] === 'string' ? normaliser(args['nom']) : '';
  if (!saisie) return { erreur: 'Indiquez un nom à chercher.' };
  const arabe = langueCourante() === 'ar';
  const titre = (l: Livre) => (arabe && l.titre_ar ? l.titre_ar : l.titre);
  const contient = (...noms: (string | null | undefined)[]) =>
    noms.some((n) => !!n && normaliser(n).includes(saisie));

  const auteurs = new Map<number, { nom: string; livres: string[] }>();
  const editeurs = new Map<number, { nom: string; pays: string | null; livres: string[] }>();
  for (const livre of await tousLesLivres(http)) {
    for (const a of livre.auteurs) {
      if (!contient(`${a.prenom} ${a.nom}`, `${a.prenom_ar ?? ''} ${a.nom_ar ?? ''}`)) continue;
      const entree = auteurs.get(a.id_auteur) ?? {
        nom: arabe ? `${a.prenom_ar ?? a.prenom} ${a.nom_ar ?? a.nom}` : `${a.prenom} ${a.nom}`,
        livres: [],
      };
      entree.livres.push(titre(livre));
      auteurs.set(a.id_auteur, entree);
    }
    const e = livre.editeur;
    if (e && contient(e.nom, e.nom_ar)) {
      const entree = editeurs.get(e.id_editeur) ?? {
        nom: arabe ? (e.nom_ar ?? e.nom) : e.nom,
        pays: e.pays ? traduire(e.pays) : null,
        livres: [],
      };
      entree.livres.push(titre(livre));
      editeurs.set(e.id_editeur, entree);
    }
  }

  if (auteurs.size === 0 && editeurs.size === 0) {
    return { trouve: false, message: traduire('Ce nom n’existe pas dans la bibliothèque.') };
  }
  return {
    trouve: true,
    auteurs: [...auteurs.values()].slice(0, RESULTATS_MAX),
    editeurs: [...editeurs.values()].slice(0, RESULTATS_MAX),
  };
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
    const voulue = normaliser(nomCategorie);
    const cat = (await categories()).find(
      (c) => normaliser(c.nom) === voulue || (!!c.nom_ar && normaliser(c.nom_ar) === voulue),
    );
    if (!cat) return { erreur: `${traduire('Catégorie inconnue')} : ${nomCategorie}` };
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
    editeur: langueCourante() === 'ar' ? (livre.editeur?.nom_ar ?? livre.editeur?.nom ?? null) : (livre.editeur?.nom ?? null),
    description: (langueCourante() === 'ar' && livre.description_ar ? livre.description_ar : livre.description)?.slice(0, 600) ?? null,
    en_vente: livre.prix_vente !== null && livre.stock_vente > 0,
    prix_vente: livre.prix_vente,
  };
}

/** Champs d'un livre transmis au modèle (jamais d'identifiant d'adhérent ni de donnée privée). */
export function resumeLivre(l: Livre) {
  const arabe = langueCourante() === 'ar';
  return {
    id_livre: l.id_livre,
    titre: arabe && l.titre_ar ? l.titre_ar : l.titre,
    auteurs: l.auteurs.map((a) =>
      arabe ? `${a.prenom_ar ?? a.prenom} ${a.nom_ar ?? a.nom}`.trim() : `${a.prenom} ${a.nom}`.trim(),
    ),
    categorie: langueCourante() === 'ar' ? (l.categorie?.nom_ar ?? l.categorie?.nom ?? null) : (l.categorie?.nom ?? null),
    annee: l.annee_publication,
    exemplaires_disponibles: l.nb_exemplaires_disponibles,
    exemplaires_total: l.quantite_totale,
  };
}
