/**
 * Configuration de production (ng build).
 * backendUrl : adresse du backend FastAPI déployé. Il doit autoriser l'origine
 * du frontend (CORS) ou être servi sur le même domaine via un reverse proxy.
 */
export const environment = {
  production: true,
  useMock: false,
  apiUrl: '/api',
  backendUrl: '/backend',
  /**
   * L'IA passe par le proxy de ng serve, qui garde la clé côté serveur.
   * En production, il faut un reverse proxy équivalent sur /ia (sinon l'IA est indisponible).
   */
  iaUrl: '/ia',
  iaModele: 'gemini-flash-lite-latest',
};
