import { API_PATHS } from '../../api/api-endpoints';
import { Livre } from '../../models';
import { requireAdmin, requireUser } from '../mock-auth';
import { LivreRow, MockDb } from '../mock-db.model';
import { toLivre } from '../mock-mappers';
import { badRequest, conflict, created, noContent, notFound, ok, route } from '../mock-router';
import {
  asBody,
  Body,
  intArray,
  matchesSearch,
  nextId,
  optionalNumber,
  optionalString,
  paginate,
  pathId,
  qBool,
  qInt,
  qString,
  requiredNumber,
  requiredString,
  sortBy,
} from '../mock-utils';

const NB_RECOMMANDATIONS = 6;

const trouverLivre = (db: MockDb, id: number) => {
  const l = db.livres.find((x) => x.id_livre === id);
  if (!l) throw notFound('Livre introuvable');
  return l;
};

/** Valide le corps d'un POST / PUT /livres (schéma LivreCreate). */
function lireLivre(
  b: Body,
  db: MockDb,
  idActuel?: number,
): Omit<LivreRow, 'id_livre' | 'quantite_totale'> {
  const isbn = requiredString(b, 'isbn', 'ISBN').replace(/[\s-]/g, '');
  if (!/^(\d{9}[\dX]|\d{13})$/.test(isbn)) throw badRequest('ISBN invalide (10 ou 13 chiffres)');
  if (db.livres.some((l) => l.isbn === isbn && l.id_livre !== idActuel)) {
    throw conflict(`Un livre avec l’ISBN ${isbn} existe déjà`);
  }

  const auteurs = intArray(b, 'auteurs', 'auteurs');
  if (auteurs.length === 0) throw badRequest('Un livre doit avoir au moins un auteur');
  const inconnu = auteurs.find((id) => !db.auteurs.some((a) => a.id_auteur === id));
  if (inconnu !== undefined) throw badRequest(`Auteur ${inconnu} inexistant`);

  const idEditeur = optionalNumber(b, 'id_editeur', 'éditeur', { entier: true });
  if (idEditeur !== null && !db.editeurs.some((e) => e.id_editeur === idEditeur)) {
    throw badRequest('Éditeur inexistant');
  }
  const idCategorie = optionalNumber(b, 'id_categorie', 'catégorie', { entier: true });
  if (idCategorie !== null && !db.categories.some((c) => c.id_categorie === idCategorie)) {
    throw badRequest('Catégorie inexistante');
  }

  const prix = optionalNumber(b, 'prix_vente', 'prix de vente', { min: 0 });
  return {
    isbn,
    titre: requiredString(b, 'titre', 'titre'),
    titre_ar: optionalString(b, 'titre_ar', 'titre arabe'),
    description: optionalString(b, 'description', 'description'),
    description_ar: optionalString(b, 'description_ar', 'description arabe'),
    annee_publication: optionalNumber(b, 'annee_publication', 'année de publication', {
      entier: true,
      min: 0,
      max: new Date().getFullYear() + 1,
    }),
    prix_vente: prix,
    // Un livre non vendu n'a pas de stock.
    stock_vente:
      prix === null ? 0 : requiredNumber(b, 'stock_vente', 'stock', { entier: true, min: 0 }),
    id_editeur: idEditeur,
    id_categorie: idCategorie,
    auteurs,
  };
}

const TRIS_LIVRE: Record<string, (l: Livre) => string | number | null> = {
  titre: (l) => l.titre,
  annee_publication: (l) => l.annee_publication,
  prix_vente: (l) => l.prix_vente,
  id_livre: (l) => l.id_livre,
  nb_exemplaires_disponibles: (l) => l.nb_exemplaires_disponibles,
};

/** Nombre d'emprunts par livre (popularité). */
function popularite(db: MockDb): Map<number, number> {
  const parExemplaire = new Map(db.exemplaires.map((x) => [x.code_barre, x.id_livre]));
  const res = new Map<number, number>();
  for (const e of db.emprunts) {
    const id = parExemplaire.get(e.code_barre);
    if (id !== undefined) res.set(id, (res.get(id) ?? 0) + 1);
  }
  return res;
}

/**
 * Score de proximité d'un livre avec un profil (auteurs et catégories appréciés).
 * Un auteur commun pèse plus lourd qu'une catégorie commune.
 */
function recommander(
  db: MockDb,
  auteurs: Set<number>,
  categories: Map<number, number>,
  exclus: Set<number>,
): Livre[] {
  const pop = popularite(db);
  return db.livres
    .filter((l) => !exclus.has(l.id_livre))
    .map((l) => ({
      l,
      score:
        l.auteurs.filter((a) => auteurs.has(a)).length * 3 +
        (l.id_categorie !== null ? (categories.get(l.id_categorie) ?? 0) : 0),
    }))
    .filter((x) => x.score > 0)
    .sort(
      (a, b) => b.score - a.score || (pop.get(b.l.id_livre) ?? 0) - (pop.get(a.l.id_livre) ?? 0),
    )
    .slice(0, NB_RECOMMANDATIONS)
    .map((x) => toLivre(db, x.l));
}

export const livresRoutes = [
  // GET /livres : catalogue public, filtres + tri + pagination
  route('GET', API_PATHS.livres.liste, ({ db, query }) => {
    const q = qString(query, 'q');
    const categorie = qInt(query, 'categorie');
    const auteur = qInt(query, 'auteur');
    const editeur = qInt(query, 'editeur');
    const disponible = qBool(query, 'disponible');
    const enVente = qBool(query, 'en_vente');

    const livres = db.livres
      .map((l) => toLivre(db, l))
      .filter(
        (l) =>
          matchesSearch(q, l.titre, l.isbn, ...l.auteurs.map((a) => `${a.prenom} ${a.nom}`)) &&
          (categorie === null || l.id_categorie === categorie) &&
          (auteur === null || l.auteurs.some((a) => a.id_auteur === auteur)) &&
          (editeur === null || l.id_editeur === editeur) &&
          // Disponibilité inconnue (visiteur sur le vrai backend) : le filtre ne s'applique pas.
          (disponible === null ||
            l.nb_exemplaires_disponibles === null ||
            l.nb_exemplaires_disponibles > 0 === disponible) &&
          (enVente === null || (l.prix_vente !== null && l.stock_vente > 0) === enVente),
      );
    return ok(paginate(sortBy(livres, qString(query, 'tri'), TRIS_LIVRE, 'titre'), query));
  }),

  route('GET', API_PATHS.livres.detail, ({ db, params }) =>
    ok(toLivre(db, trouverLivre(db, pathId(params)))),
  ),

  route('POST', API_PATHS.livres.liste, (ctx) => {
    requireAdmin(ctx);
    const row: LivreRow = {
      id_livre: nextId(ctx.db.livres, (l) => l.id_livre),
      quantite_totale: 0, // aucun exemplaire à la création
      ...lireLivre(asBody(ctx.body), ctx.db),
    };
    ctx.db.livres.push(row);
    return created(toLivre(ctx.db, row));
  }),

  route('PUT', API_PATHS.livres.detail, (ctx) => {
    requireAdmin(ctx);
    const livre = trouverLivre(ctx.db, pathId(ctx.params));
    Object.assign(livre, lireLivre(asBody(ctx.body), ctx.db, livre.id_livre));
    return ok(toLivre(ctx.db, livre));
  }),

  // Suppression refusée si le livre a un historique (emprunts, commandes, réservations actives).
  route('DELETE', API_PATHS.livres.detail, (ctx) => {
    requireAdmin(ctx);
    const { db } = ctx;
    const livre = trouverLivre(db, pathId(ctx.params));
    const codes = new Set(
      db.exemplaires.filter((x) => x.id_livre === livre.id_livre).map((x) => x.code_barre),
    );
    if (db.emprunts.some((e) => codes.has(e.code_barre))) {
      throw conflict('Ce livre a un historique d’emprunts : il ne peut pas être supprimé');
    }
    if (db.lignes_commande.some((l) => l.id_livre === livre.id_livre)) {
      throw conflict('Ce livre figure dans des commandes : il ne peut pas être supprimé');
    }
    if (
      db.reservations.some(
        (r) => r.id_livre === livre.id_livre && ['en_attente', 'prete'].includes(r.statut),
      )
    ) {
      throw conflict('Ce livre a des réservations en cours');
    }
    db.exemplaires = db.exemplaires.filter((x) => x.id_livre !== livre.id_livre);
    db.reservations = db.reservations.filter((r) => r.id_livre !== livre.id_livre);
    db.lignes_panier = db.lignes_panier.filter((l) => l.id_livre !== livre.id_livre);
    db.livres = db.livres.filter((l) => l.id_livre !== livre.id_livre);
    return noContent();
  }),

  // « Vous aimerez aussi » : même auteur ou même catégorie
  route('GET', API_PATHS.livres.recommandations, ({ db, params }) => {
    const livre = trouverLivre(db, pathId(params));
    const categories = new Map(livre.id_categorie !== null ? [[livre.id_categorie, 1]] : []);
    return ok(recommander(db, new Set(livre.auteurs), categories, new Set([livre.id_livre])));
  }),

  // Recommandations personnalisées d'après l'historique d'emprunts
  route('GET', API_PATHS.recommandations.moi, (ctx) => {
    const user = requireUser(ctx);
    const { db } = ctx;
    const parExemplaire = new Map(db.exemplaires.map((x) => [x.code_barre, x.id_livre]));
    const lus = new Set(
      db.emprunts
        .filter((e) => e.id_utilisateur === user.id_utilisateur)
        .map((e) => parExemplaire.get(e.code_barre))
        .filter((id) => id !== undefined),
    );
    const auteurs = new Set<number>();
    const categories = new Map<number, number>();
    for (const id of lus) {
      const l = trouverLivre(db, id);
      l.auteurs.forEach((a) => auteurs.add(a));
      if (l.id_categorie !== null)
        categories.set(l.id_categorie, (categories.get(l.id_categorie) ?? 0) + 1);
    }
    const recos = recommander(db, auteurs, categories, lus);
    if (recos.length > 0) return ok(recos);

    // Pas d'historique : on propose les livres les plus empruntés.
    const pop = popularite(db);
    return ok(
      [...db.livres]
        .sort((a, b) => (pop.get(b.id_livre) ?? 0) - (pop.get(a.id_livre) ?? 0))
        .slice(0, NB_RECOMMANDATIONS)
        .map((l) => toLivre(db, l)),
    );
  }),
];
