import { API_PATHS } from '../../api/api-endpoints';
import { Auteur, Categorie, Editeur } from '../../models';
import { MockDb } from '../mock-db.model';
import { conflict } from '../mock-router';
import { normalize, optionalString, requiredString } from '../mock-utils';
import { crudRoutes } from './crud-routes';

/** Empêche de supprimer une ligne encore utilisée par des livres. */
function verifierNonUtilise(
  db: MockDb,
  utilise: (l: MockDb['livres'][number]) => boolean,
  quoi: string,
) {
  const n = db.livres.filter(utilise).length;
  if (n > 0)
    throw conflict(
      `Impossible de supprimer ${quoi} : ${n} livre${n > 1 ? 's l’utilisent' : ' l’utilise'}`,
    );
}

export const auteursRoutes = crudRoutes<Auteur>({
  paths: API_PATHS.auteurs,
  table: (db) => db.auteurs,
  id: (a) => a.id_auteur,
  introuvable: 'Auteur introuvable',
  recherche: (a) => [a.nom, a.prenom, `${a.prenom} ${a.nom}`, a.nationalite ?? ''],
  tris: { nom: (a) => a.nom, prenom: (a) => a.prenom, nationalite: (a) => a.nationalite },
  triDefaut: 'nom',
  lire: (b, _db, id) => ({
    id_auteur: id,
    nom: requiredString(b, 'nom', 'nom'),
    nom_ar: optionalString(b, 'nom_ar', 'nom arabe'),
    prenom: requiredString(b, 'prenom', 'prénom'),
    prenom_ar: optionalString(b, 'prenom_ar', 'prénom arabe'),
    nationalite: optionalString(b, 'nationalite', 'nationalité'),
  }),
  avantSuppression: (db, id) => verifierNonUtilise(db, (l) => l.auteurs.includes(id), 'cet auteur'),
});

export const editeursRoutes = crudRoutes<Editeur>({
  paths: API_PATHS.editeurs,
  table: (db) => db.editeurs,
  id: (e) => e.id_editeur,
  introuvable: 'Éditeur introuvable',
  recherche: (e) => [e.nom, e.pays ?? ''],
  tris: { nom: (e) => e.nom, pays: (e) => e.pays },
  triDefaut: 'nom',
  lire: (b, _db, id) => ({
    id_editeur: id,
    nom: requiredString(b, 'nom', 'nom'),
    nom_ar: optionalString(b, 'nom_ar', 'nom arabe'),
    pays: optionalString(b, 'pays', 'pays'),
  }),
  avantSuppression: (db, id) => verifierNonUtilise(db, (l) => l.id_editeur === id, 'cet éditeur'),
});

export const categoriesRoutes = crudRoutes<Categorie>({
  paths: API_PATHS.categories,
  table: (db) => db.categories,
  id: (c) => c.id_categorie,
  introuvable: 'Catégorie introuvable',
  recherche: (c) => [c.nom],
  tris: { nom: (c) => c.nom, id_categorie: (c) => c.id_categorie },
  triDefaut: 'nom',
  lire: (b, db, id, idActuel) => {
    const nom = requiredString(b, 'nom', 'nom');
    // Le nom d'une catégorie est unique.
    if (
      db.categories.some((c) => c.id_categorie !== idActuel && normalize(c.nom) === normalize(nom))
    ) {
      throw conflict(`La catégorie « ${nom} » existe déjà`);
    }
    return { id_categorie: id, nom };
  },
  avantSuppression: (db, id) =>
    verifierNonUtilise(db, (l) => l.id_categorie === id, 'cette catégorie'),
});
