import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_PATHS, apiUrl } from '../api/api-endpoints';
import { toHttpParams } from '../api/http-params';
import {
  Page,
  ProfilUpdate,
  Utilisateur,
  UtilisateurCreate,
  UtilisateurCree,
  UtilisateurFiltres,
  UtilisateurUpdate,
} from '../models';

/** Comptes utilisateurs. Règle 11 : pas de suppression, seulement activation / désactivation. */
@Injectable({ providedIn: 'root' })
export class UtilisateurService {
  private readonly http = inject(HttpClient);

  list(filtres?: UtilisateurFiltres): Observable<Page<Utilisateur>> {
    return this.http.get<Page<Utilisateur>>(apiUrl(API_PATHS.utilisateurs.liste), {
      params: toHttpParams(filtres),
    });
  }

  get(id: number): Observable<Utilisateur> {
    return this.http.get<Utilisateur>(apiUrl(API_PATHS.utilisateurs.detail, { id }));
  }

  create(body: UtilisateurCreate): Observable<UtilisateurCree> {
    return this.http.post<UtilisateurCree>(apiUrl(API_PATHS.utilisateurs.liste), body);
  }

  update(id: number, body: UtilisateurUpdate): Observable<Utilisateur> {
    return this.http.put<Utilisateur>(apiUrl(API_PATHS.utilisateurs.detail, { id }), body);
  }

  activer(id: number): Observable<Utilisateur> {
    return this.http.patch<Utilisateur>(apiUrl(API_PATHS.utilisateurs.activer, { id }), {});
  }

  desactiver(id: number): Observable<Utilisateur> {
    return this.http.patch<Utilisateur>(apiUrl(API_PATHS.utilisateurs.desactiver, { id }), {});
  }

  /** Met à jour le profil de l'utilisateur connecté. */
  updateProfil(body: ProfilUpdate): Observable<Utilisateur> {
    return this.http.put<Utilisateur>(apiUrl(API_PATHS.utilisateurs.moi), body);
  }
}
