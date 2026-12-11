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
};
