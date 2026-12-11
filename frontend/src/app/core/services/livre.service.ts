import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_PATHS, apiUrl } from '../api/api-endpoints';
import { Livre, LivreCreate, LivreFiltres } from '../models';
import { CrudService } from './crud.service';

/** Catalogue des livres + recommandations. */
@Injectable({ providedIn: 'root' })
export class LivreService extends CrudService<Livre, LivreCreate, LivreFiltres> {
  protected readonly paths = API_PATHS.livres;

  /** « Vous aimerez aussi » : même auteur ou même catégorie. */
  recommandations(id: number): Observable<Livre[]> {
    return this.http.get<Livre[]>(apiUrl(API_PATHS.livres.recommandations, { id }));
  }

  /** Recommandations personnalisées d'après l'historique d'emprunts de l'utilisateur connecté. */
  mesRecommandations(): Observable<Livre[]> {
    return this.http.get<Livre[]>(apiUrl(API_PATHS.recommandations.moi));
  }
}
