/**
 * Configuration de production (ng build), hébergement Hostinger : voir docs/DEPLOIEMENT.md.
 *
 * Le site est installé dans le sous-dossier /biblio/ (https://devchoukri.com/biblio/) :
 * le même chemin est dans « baseHref » (angular.json, configuration production).
 * Pour changer de dossier, modifier les trois valeurs ensemble.
 *
 * Le backend FastAPI (https://biblio-e5d1f12b.fastapicloud.dev) n'autorise pas le CORS :
 * le navigateur appelle donc /biblio/backend et /biblio/ia sur le domaine du
 * frontend, et public/proxy.php relaie vers le backend et vers l'API Gemini
 * (clé gardée sur le serveur). L'adresse du backend se règle dans bibliotheque-config.php.
 */
export const environment = {
  production: true,
  useMock: false,
  apiUrl: '/api',
  backendUrl: '/biblio/backend',
  iaUrl: '/biblio/ia',
  /** Doit faire partie de « modeles_ia » dans bibliotheque-config.php. */
  iaModele: 'gemini-flash-lite-latest',
};
