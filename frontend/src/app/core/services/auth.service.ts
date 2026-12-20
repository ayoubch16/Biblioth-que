import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map } from 'rxjs';
import { API_PATHS, apiUrl } from '../api/api-endpoints';
import { sansGestionErreur } from '../api/http-context';
import { STORAGE_KEYS } from '../config/app.constants';
import { LoginRequest, RegisterRequest, Role, TokenResponse, Utilisateur } from '../models';
import { PanierService } from './panier.service';

/** Attente maximale de la vérification de session au démarrage, avant d'afficher l'application. */
const DELAI_VERIFICATION_MS = 8000;

interface Session {
  token: string;
  utilisateur: Utilisateur;
}

function lireSession(): Session | null {
  try {
    const brut = localStorage.getItem(STORAGE_KEYS.session);
    const s = brut ? (JSON.parse(brut) as Partial<Session>) : null;
    return s?.token && s.utilisateur ? (s as Session) : null;
  } catch {
    return null;
  }
}

function ecrireSession(session: Session | null): void {
  try {
    if (session) localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEYS.session);
  } catch {
    // Stockage indisponible : la session ne survivra pas au rafraîchissement.
  }
}

/**
 * Authentification : session (token + utilisateur) conservée dans un signal et
 * dans le localStorage. Fonctionne à l'identique avec le mock et avec FastAPI.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly panier = inject(PanierService);

  private readonly session = signal<Session | null>(lireSession());
  /**
   * Vrai une fois que l'utilisateur a été reçu du serveur pendant ce chargement de page
   * (connexion ou vérification de session). Le localStorage peut contenir un ancien état.
   */
  private readonly utilisateurVerifie = signal(false);

  readonly utilisateur = computed(() => this.session()?.utilisateur ?? null);
  readonly token = computed(() => this.session()?.token ?? null);
  readonly estConnecte = computed(() => this.session() !== null);
  readonly role = computed<Role | null>(() => this.utilisateur()?.role ?? null);
  readonly estAdmin = computed(() => this.role() === 'admin');
  readonly estAdherent = computed(() => this.role() === 'adherent');
  /**
   * Compte créé par un administrateur : le mot de passe temporaire doit être changé.
   * Ne s'affiche qu'après confirmation par le serveur, jamais sur la seule base du localStorage.
   */
  readonly doitChangerMotDePasse = computed(
    () => this.utilisateurVerifie() && this.utilisateur()?.doit_changer_mot_de_passe === true,
  );

  /** Les erreurs (401 identifiants, 403 compte désactivé) sont affichées par le formulaire. */
  login(credentials: LoginRequest): Observable<Utilisateur> {
    return this.http
      .post<TokenResponse>(apiUrl(API_PATHS.auth.login), credentials, {
        context: sansGestionErreur(),
      })
      .pipe(map((res) => this.ouvrirSession(res)));
  }

  register(data: RegisterRequest): Observable<Utilisateur> {
    return this.http
      .post<TokenResponse>(apiUrl(API_PATHS.auth.register), data, { context: sansGestionErreur() })
      .pipe(map((res) => this.ouvrirSession(res)));
  }

  /**
   * Vérifie la session restaurée au démarrage (token encore valide, compte
   * toujours actif) et rafraîchit les informations de l'utilisateur.
   * La promesse est résolue dès que le serveur répond (ou après un délai maximum),
   * pour que l'application attende ces informations avant de s'afficher.
   * Un 401 est traité par l'errorInterceptor (déconnexion).
   */
  verifierSession(): Promise<void> {
    if (!this.estConnecte()) return Promise.resolve();
    const verification = new Promise<void>((resolve) => {
      this.http.get<Utilisateur>(apiUrl(API_PATHS.auth.me)).subscribe({
        next: (u) => {
          this.majUtilisateur(u);
          this.utilisateurVerifie.set(true);
          resolve();
        },
        error: () => resolve(), // déjà géré globalement
      });
    });
    const delai = new Promise<void>((resolve) => setTimeout(resolve, DELAI_VERIFICATION_MS));
    return Promise.race([verification, delai]);
  }

  /** Met à jour l'utilisateur de la session (ex. après modification du profil). */
  majUtilisateur(utilisateur: Utilisateur): void {
    const s = this.session();
    if (!s) return;
    this.definirSession({ ...s, utilisateur });
  }

  /** Ferme la session et renvoie vers la page de connexion. */
  logout(options: { returnUrl?: string } = {}): void {
    this.definirSession(null);
    this.panier.vider();
    void this.router.navigate(['/connexion'], {
      queryParams: options.returnUrl ? { returnUrl: options.returnUrl } : {},
    });
  }

  /** Page « Mon profil » de l'espace correspondant au rôle. */
  profil(role: Role | null = this.role()): string {
    return role === 'admin' ? '/admin/profil' : '/espace/profil';
  }

  /** Page d'accueil de l'espace correspondant au rôle. */
  accueil(role: Role | null = this.role()): string {
    return role === 'admin' ? '/admin' : role === 'adherent' ? '/espace' : '/';
  }

  private ouvrirSession(res: TokenResponse): Utilisateur {
    this.panier.vider(); // le panier d'un éventuel utilisateur précédent
    this.definirSession({ token: res.access_token, utilisateur: res.utilisateur });
    this.utilisateurVerifie.set(true); // reçu à l'instant du serveur
    return res.utilisateur;
  }

  private definirSession(session: Session | null): void {
    this.session.set(session);
    ecrireSession(session);
  }
}
