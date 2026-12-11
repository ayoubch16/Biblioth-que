import { Type } from '@angular/core';
import {
  Auteur,
  AuteurCreate,
  Categorie,
  CategorieCreate,
  Editeur,
  EditeurCreate,
} from '../../../core/models';
import { CachedCrudService } from '../../../core/services/crud.service';
import {
  AuteurService,
  CategorieService,
  EditeurService,
} from '../../../core/services/referentiels.service';

/** Champ texte d'un référentiel (tous les champs sont des chaînes). */
export interface ChampReferentiel {
  cle: string;
  libelle: string;
  requis?: boolean;
}

/** Valeurs saisies dans le formulaire (clé → texte ou null si vide). */
export type ValeursReferentiel = Record<string, string | null>;

/**
 * Description d'un référentiel pour la page générique.
 * Les méthodes (et non des propriétés-fonctions) permettent de ranger
 * une config typée ReferentielConfig<Auteur, AuteurCreate> dans un ReferentielConfig.
 */
export interface ReferentielConfig<T = object, C = object> {
  titre: string;
  description: string;
  /** Nom au singulier avec article, ex. « un auteur ». */
  unNom: string;
  /** Nom au singulier avec article défini, ex. « l'auteur ». */
  leNom: string;
  icone: string;
  service: Type<CachedCrudService<T, C>>;
  champs: readonly ChampReferentiel[];
  id(item: T): number;
  /** Libellé affiché (confirmation, messages). */
  libelle(item: T): string;
  valeur(item: T, cle: string): string | null;
  versCreate(v: ValeursReferentiel): C;
}

/** Définit une config typée ; la page générique la manipule sans connaître T et C. */
export const defineReferentiel = <T, C>(cfg: ReferentielConfig<T, C>): ReferentielConfig =>
  cfg as unknown as ReferentielConfig;

const texte = (v: ValeursReferentiel, cle: string) => (v[cle] ?? '').trim();
const texteOuNull = (v: ValeursReferentiel, cle: string) => texte(v, cle) || null;

export const AUTEURS = defineReferentiel<Auteur, AuteurCreate>({
  titre: 'Auteurs',
  description: 'Les auteurs sont associés aux livres (au moins un par livre).',
  unNom: 'un auteur',
  leNom: 'l’auteur',
  icone: 'history_edu',
  service: AuteurService,
  champs: [
    { cle: 'prenom', libelle: 'Prénom', requis: true },
    { cle: 'nom', libelle: 'Nom', requis: true },
    { cle: 'nationalite', libelle: 'Nationalité' },
  ],
  id: (a) => a.id_auteur,
  libelle: (a) => `${a.prenom} ${a.nom}`,
  valeur: (a, cle) => (cle === 'prenom' ? a.prenom : cle === 'nom' ? a.nom : a.nationalite),
  versCreate: (v) => ({
    prenom: texte(v, 'prenom'),
    nom: texte(v, 'nom'),
    nationalite: texteOuNull(v, 'nationalite'),
  }),
});

export const EDITEURS = defineReferentiel<Editeur, EditeurCreate>({
  titre: 'Éditeurs',
  description: 'Maisons d’édition (facultatif pour un livre).',
  unNom: 'un éditeur',
  leNom: 'l’éditeur',
  icone: 'domain',
  service: EditeurService,
  champs: [
    { cle: 'nom', libelle: 'Nom', requis: true },
    { cle: 'pays', libelle: 'Pays' },
  ],
  id: (e) => e.id_editeur,
  libelle: (e) => e.nom,
  valeur: (e, cle) => (cle === 'nom' ? e.nom : e.pays),
  versCreate: (v) => ({ nom: texte(v, 'nom'), pays: texteOuNull(v, 'pays') }),
});

export const CATEGORIES = defineReferentiel<Categorie, CategorieCreate>({
  titre: 'Catégories',
  description: 'Classement thématique du catalogue (nom unique).',
  unNom: 'une catégorie',
  leNom: 'la catégorie',
  icone: 'category',
  service: CategorieService,
  champs: [{ cle: 'nom', libelle: 'Nom', requis: true }],
  id: (c) => c.id_categorie,
  libelle: (c) => c.nom,
  valeur: (c) => c.nom,
  versCreate: (v) => ({ nom: texte(v, 'nom') }),
});
