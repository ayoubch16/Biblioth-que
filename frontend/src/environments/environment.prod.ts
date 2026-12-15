/**
 * Configuration de production (ng build), hébergement Hostinger : voir docs/DEPLOIEMENT.md.
 *
 * Le backend FastAPI (https://biblio.fastapicloud.dev) n'autorise pas le CORS :
 * le navigateur appelle donc /backend et /ia sur le domaine du frontend, et
 * public/proxy.php relaie vers le backend et vers l'API Gemini (clé gardée sur
 * le serveur). L'adresse du backend se règle dans bibliotheque-config.php.
 *
 * Site installé dans un sous-dossier (ex. https://domaine.com/biblio/) :
 * préfixer backendUrl et iaUrl ('/biblio/backend', '/biblio/ia') et construire
 * avec --base-href /biblio/.
 */
export const environment = {
  production: true,
  useMock: false,
  apiUrl: '/api',
  backendUrl: '/backend',
  iaUrl: '/ia',
  /** Doit faire partie de « modeles_ia » dans bibliotheque-config.php. */
  iaModele: 'gemini-flash-lite-latest',
};
