import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API_PATHS, apiUrl } from '../api/api-endpoints';
import { LignePanierCreate, LignePanierUpdate, Panier, ValidationPanier } from '../models';

/**
 * Panier de l'adhérent connecté. L'état est conservé dans un signal partagé :
 * le badge de l'en-tête et la page Panier restent synchronisés.
 */
@Injectable({ providedIn: 'root' })
export class PanierService {
  private readonly http = inject(HttpClient);
  private readonly etat = signal<Panier | null>(null);

  /** Dernier état connu du panier (null tant qu'il n'est pas chargé). */
  readonly panier = this.etat.asReadonly();
  /** Nombre d'articles (somme des quantités). */
  readonly nbArticles = computed(
    () => this.etat()?.lignes.reduce((s, l) => s + l.quantite, 0) ?? 0,
  );
  readonly total = computed(() => this.etat()?.total ?? 0);

  /** Charge (ou crée) le panier actif. */
  charger(): Observable<Panier> {
    return this.http
      .get<Panier>(apiUrl(API_PATHS.panier.panier))
      .pipe(tap((p) => this.etat.set(p)));
  }

  ajouter(ligne: LignePanierCreate): Observable<Panier> {
    return this.http
      .post<Panier>(apiUrl(API_PATHS.panier.lignes), ligne)
      .pipe(tap((p) => this.etat.set(p)));
  }

  modifier(idLivre: number, maj: LignePanierUpdate): Observable<Panier> {
    return this.http
      .patch<Panier>(apiUrl(API_PATHS.panier.ligne, { id_livre: idLivre }), maj)
      .pipe(tap((p) => this.etat.set(p)));
  }

  retirer(idLivre: number): Observable<Panier> {
    return this.http
      .delete<Panier>(apiUrl(API_PATHS.panier.ligne, { id_livre: idLivre }))
      .pipe(tap((p) => this.etat.set(p)));
  }

  /** Valide le panier : commande + réservations. Le panier actif suivant sera vide. */
  valider(): Observable<ValidationPanier> {
    return this.http
      .post<ValidationPanier>(apiUrl(API_PATHS.panier.valider), {})
      .pipe(tap(() => this.etat.set(null)));
  }

  /** Oublie le panier (déconnexion). */
  vider(): void {
    this.etat.set(null);
  }
}
