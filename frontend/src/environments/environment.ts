/**
 * Configuration de développement (ng serve).
 *
 * useMock = true  → les requêtes HTTP sont interceptées et servies depuis
 *                   src/assets/mock/db.json (faux backend en mémoire).
 * useMock = false → les requêtes sont traduites par l'adaptateur (core/backend/)
 *                   vers le vrai backend FastAPI, joint via backendUrl.
 *
 * apiUrl est l'adresse « virtuelle » du contrat docs/API.md : elle n'est jamais
 * appelée telle quelle, le mock ou l'adaptateur répond à sa place.
 * backendUrl passe par le proxy de ng serve (proxy.conf.json → http://localhost:8000),
 * ce qui évite les problèmes de CORS.
 */
export const environment = {
  production: false,
  useMock: false,
  apiUrl: '/api',
  backendUrl: '/backend',
  /** Proxy vers l'API Gemini : proxy.conf.js y ajoute la clé GEMINI_API_KEY. */
  iaUrl: '/ia',
  /**
   * Modèle Gemini : alias « lite » tenu à jour par Google, rapide (~1 s par appel).
   * gemini-flash-latest répond mieux mais prend ~20 s par appel en offre gratuite.
   */
  iaModele: 'gemini-flash-lite-latest',
};
