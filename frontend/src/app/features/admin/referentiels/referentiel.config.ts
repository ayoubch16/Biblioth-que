import { traduire } from '../../../core/i18n/langue.service';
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
  get titre() { return traduire('Auteurs'); },
  get description() { return traduire('Les auteurs sont associés aux livres (au moins un par livre).'); },
  get unNom() { return traduire('un auteur'); },
  get leNom() { return traduire('l’auteur'); },
  icone: 'history_edu',
  service: AuteurService,
  champs: [
    { cle: 'prenom', get libelle() { return traduire('Prénom'); }, requis: true },
    { cle: 'prenom_ar', get libelle() { return traduire('Prénom (arabe)'); } },
    { cle: 'nom', get libelle() { return traduire('Nom'); }, requis: true },
    { cle: 'nom_ar', get libelle() { return traduire('Nom (arabe)'); } },
    { cle: 'nationalite', get libelle() { return traduire('Nationalité'); } },
  ],
  id: (a) => a.id_auteur,
  libelle: (a) => `${a.prenom} ${a.nom}`,
  valeur: (a, cle) =>
    cle === 'prenom' ? a.prenom
    : cle === 'nom' ? a.nom
    : cle === 'nom_ar' ? (a.nom_ar ?? null)
    : cle === 'prenom_ar' ? (a.prenom_ar ?? null)
    : a.nationalite,
  versCreate: (v) => ({
    prenom: texte(v, 'prenom'),
    prenom_ar: texteOuNull(v, 'prenom_ar'),
    nom: texte(v, 'nom'),
    nom_ar: texteOuNull(v, 'nom_ar'),
    nationalite: texteOuNull(v, 'nationalite'),
  }),
});

export const EDITEURS = defineReferentiel<Editeur, EditeurCreate>({
  get titre() { return traduire('Éditeurs'); },
  get description() { return traduire('Maisons d’édition (facultatif pour un livre).'); },
  get unNom() { return traduire('un éditeur'); },
  get leNom() { return traduire('l’éditeur'); },
  icone: 'domain',
  service: EditeurService,
  champs: [
    { cle: 'nom', get libelle() { return traduire('Nom'); }, requis: true },
    { cle: 'nom_ar', get libelle() { return traduire('Nom (arabe)'); } },
    { cle: 'pays', get libelle() { return traduire('Pays'); } },
  ],
  id: (e) => e.id_editeur,
  libelle: (e) => e.nom,
  valeur: (e, cle) => (cle === 'nom' ? e.nom : cle === 'nom_ar' ? (e.nom_ar ?? null) : e.pays),
  versCreate: (v) => ({
    nom: texte(v, 'nom'),
    nom_ar: texteOuNull(v, 'nom_ar'),
    pays: texteOuNull(v, 'pays'),
  }),
});

export const CATEGORIES = defineReferentiel<Categorie, CategorieCreate>({
  get titre() { return traduire('Catégories'); },
  get description() { return traduire('Classement thématique du catalogue (nom unique).'); },
  get unNom() { return traduire('une catégorie'); },
  get leNom() { return traduire('la catégorie'); },
  icone: 'category',
  service: CategorieService,
  champs: [
    { cle: 'nom', get libelle() { return traduire('Nom'); }, requis: true },
    { cle: 'nom_ar', get libelle() { return traduire('Nom (arabe)'); } },
  ],
  id: (c) => c.id_categorie,
  libelle: (c) => c.nom,
  valeur: (c, cle) => (cle === 'nom_ar' ? (c.nom_ar ?? null) : c.nom),
  versCreate: (v) => ({ nom: texte(v, 'nom'), nom_ar: texteOuNull(v, 'nom_ar') }),
});
