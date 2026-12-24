/**
 * Génère src/environments/environment.ts (développement) et environment.prod.ts (production)
 * à partir de .env.development et .env.production.
 *
 * Lancé automatiquement par npm avant start, watch, test, build et build:stats.
 * Ne pas modifier les fichiers générés : modifier les .env puis relancer
 * « npm run env:generate ».
 *
 * Vérifie que :
 *   - toutes les variables APP_* sont présentes et les booléens valent true/false ;
 *   - useMock n'est jamais activé en production ;
 *   - APP_BASE_HREF égale le baseHref de angular.json pour le mode concerné.
 */
const fs = require('node:fs');
const path = require('node:path');
const { lireEnv, RACINE } = require('./lire-env');

const CLES_REQUISES = [
  'APP_PRODUCTION',
  'APP_USE_MOCK',
  'APP_API_URL',
  'APP_BACKEND_URL',
  'APP_IA_URL',
  'APP_IA_MODELE',
  'APP_BASE_HREF',
];

/** Modes et fichiers de sortie. */
const CIBLES = [
  { mode: 'development', sortie: 'src/environments/environment.ts' },
  { mode: 'production', sortie: 'src/environments/environment.prod.ts' },
];

function erreur(mode, message) {
  throw new Error(`[env] .env.${mode} : ${message}`);
}

function booleen(v, mode, cle) {
  if (v !== 'true' && v !== 'false') erreur(mode, `${cle} doit valoir true ou false (reçu « ${v} »)`);
  return v === 'true';
}

function url(v, mode, cle) {
  if (!/^(\/|https?:\/\/)/.test(v)) erreur(mode, `${cle} doit commencer par / ou http(s):// (reçu « ${v} »)`);
  return v;
}

/** baseHref déclaré dans angular.json pour la configuration du mode (« / » si absent). */
function baseHrefAngular(mode) {
  const angular = JSON.parse(fs.readFileSync(path.join(RACINE, 'angular.json'), 'utf8'));
  const projet = Object.values(angular.projects)[0];
  return projet.architect.build.configurations?.[mode]?.baseHref ?? '/';
}

function construire(mode) {
  const v = lireEnv(mode);
  const manquantes = CLES_REQUISES.filter((cle) => !v[cle]);
  if (manquantes.length) erreur(mode, `variables manquantes : ${manquantes.join(', ')}`);

  const env = {
    production: booleen(v.APP_PRODUCTION, mode, 'APP_PRODUCTION'),
    useMock: booleen(v.APP_USE_MOCK, mode, 'APP_USE_MOCK'),
    apiUrl: url(v.APP_API_URL, mode, 'APP_API_URL'),
    backendUrl: url(v.APP_BACKEND_URL, mode, 'APP_BACKEND_URL'),
    iaUrl: url(v.APP_IA_URL, mode, 'APP_IA_URL'),
    iaModele: v.APP_IA_MODELE,
  };

  if (env.production && env.useMock) erreur(mode, 'APP_USE_MOCK=true est interdit en production');
  if (env.production !== (mode === 'production'))
    erreur(mode, 'APP_PRODUCTION doit valoir true en production et false en développement');

  const baseHref = baseHrefAngular(mode);
  if (v.APP_BASE_HREF !== baseHref)
    erreur(mode, `APP_BASE_HREF (« ${v.APP_BASE_HREF} ») doit égaler le baseHref d’angular.json (« ${baseHref} »)`);

  return env;
}

/** Valeur TypeScript d'une chaîne, entre apostrophes comme le reste du code. */
const ts = (s) => `'${String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

function contenu(mode, env) {
  return `// GÉNÉRÉ par scripts/generer-environnement.js depuis .env.${mode}. Ne pas modifier à la main.
// Pour changer une valeur : modifier .env.${mode} (ou .env.${mode}.local), puis « npm run env:generate ».

export const environment = {
  production: ${env.production},
  useMock: ${env.useMock},
  apiUrl: ${ts(env.apiUrl)},
  backendUrl: ${ts(env.backendUrl)},
  iaUrl: ${ts(env.iaUrl)},
  iaModele: ${ts(env.iaModele)},
};
`;
}

for (const { mode, sortie } of CIBLES) {
  const env = construire(mode);
  fs.writeFileSync(path.join(RACINE, sortie), contenu(mode, env), 'utf8');
  console.log(`[env] ${sortie} généré depuis .env.${mode}`);
}
