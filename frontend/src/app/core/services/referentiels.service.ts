import { Injectable } from '@angular/core';
import { API_PATHS } from '../api/api-endpoints';
import {
  Auteur,
  AuteurCreate,
  Categorie,
  CategorieCreate,
  Editeur,
  EditeurCreate,
} from '../models';
import { CachedCrudService } from './crud.service';

/** Auteurs : CRUD + cache (référentiel). */
@Injectable({ providedIn: 'root' })
export class AuteurService extends CachedCrudService<Auteur, AuteurCreate> {
  protected readonly paths = API_PATHS.auteurs;
}

/** Éditeurs : CRUD + cache (référentiel). */
@Injectable({ providedIn: 'root' })
export class EditeurService extends CachedCrudService<Editeur, EditeurCreate> {
  protected readonly paths = API_PATHS.editeurs;
}

/** Catégories : CRUD + cache (référentiel). */
@Injectable({ providedIn: 'root' })
export class CategorieService extends CachedCrudService<Categorie, CategorieCreate> {
  protected readonly paths = API_PATHS.categories;
}
