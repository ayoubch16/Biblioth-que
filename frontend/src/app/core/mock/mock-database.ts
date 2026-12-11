import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, defer, map, of, shareReplay, tap } from 'rxjs';
import { STORAGE_KEYS } from '../config/app.constants';
import { MockDb } from './mock-db.model';
import { MockStore } from './mock-engine';
import { addDays, diffDays, today } from './mock-utils';

const DB_URL = 'assets/mock/db.json';

/**
 * Recale toutes les dates du jeu de données sur la date du jour : un emprunt
 * « en retard de 7 jours » à la génération le reste, quel que soit le jour de la démo.
 */
export function rebaserDates(db: MockDb, aujourdhui = today()): MockDb {
  const delta = diffDays(db._meta.date_reference, aujourdhui);
  if (delta === 0) return db;
  const d = (iso: string) => addDays(iso, delta);
  const dOpt = (iso: string | null) => (iso === null ? null : d(iso));

  db.utilisateurs.forEach((u) => (u.date_inscription = d(u.date_inscription)));
  db.emprunts.forEach((e) => {
    e.date_emprunt = d(e.date_emprunt);
    e.date_retour_prevue = d(e.date_retour_prevue);
    e.date_retour_effective = dOpt(e.date_retour_effective);
  });
  db.reservations.forEach((r) => (r.date_reservation = d(r.date_reservation)));
  db.paniers.forEach((p) => (p.date_creation = d(p.date_creation)));
  db.commandes.forEach((c) => (c.date_commande = d(c.date_commande)));
  db._meta.date_reference = aujourdhui;
  return db;
}

/**
 * Base de données en mémoire du faux backend.
 * - chargée une seule fois depuis db.json (ou depuis le localStorage si la démo a déjà été modifiée) ;
 * - sauvegardée dans le localStorage après chaque écriture réussie ;
 * - réinitialisable (bouton « Réinitialiser les données de démo »).
 */
@Injectable({ providedIn: 'root' })
export class MockDatabase implements MockStore {
  /** HttpClient sans intercepteurs : le chargement de db.json ne doit pas passer par le mock. */
  private readonly http = new HttpClient(inject(HttpBackend));
  private db: MockDb | null = null;
  private chargement$: Observable<MockDb> | null = null;

  /** Émet une fois la base prête (chargée au premier appel seulement). */
  ready(): Observable<MockDb> {
    if (this.db) return of(this.db);
    this.chargement$ ??= defer(() => {
      const sauvegarde = this.lireSauvegarde();
      return sauvegarde ? of(sauvegarde) : this.http.get<MockDb>(DB_URL);
    }).pipe(
      map((db) => rebaserDates(db)),
      tap((db) => (this.db = db)),
      shareReplay(1),
    );
    return this.chargement$;
  }

  get(): MockDb {
    if (!this.db) throw new Error('MockDatabase : base non chargée (appeler ready() avant)');
    return this.db;
  }

  set(db: MockDb): void {
    this.db = db;
  }

  /** Sauvegarde l'état courant (appelé après chaque écriture réussie). */
  persist(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.mockDb, JSON.stringify(this.db));
    } catch {
      // Stockage plein ou indisponible : les données restent en mémoire pour la session.
    }
  }

  /** Efface les modifications de la démo et recharge db.json. */
  reset(): Observable<MockDb> {
    try {
      localStorage.removeItem(STORAGE_KEYS.mockDb);
    } catch {
      // ignoré
    }
    this.db = null;
    this.chargement$ = null;
    return this.ready();
  }

  private lireSauvegarde(): MockDb | null {
    try {
      const brut = localStorage.getItem(STORAGE_KEYS.mockDb);
      return brut ? (JSON.parse(brut) as MockDb) : null;
    } catch {
      return null;
    }
  }
}
