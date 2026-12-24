/**
 * Lecture des fichiers .env du frontend (utilisé par generer-environnement.js et proxy.conf.js).
 *
 * Priorité, de la plus forte à la plus faible :
 *   1. variables du shell (APP_* et PROXY_*), ex. $env:APP_BACKEND_URL="..." ;
 *   2. .env.<mode>.local (non versionné, pour les réglages personnels) ;
 *   3. .env.<mode> (versionné, sans secret).
 *
 * La clé GEMINI_API_KEY n'est jamais lue ici : elle reste dans le shell (voir proxy.conf.js).
 */
const fs = require('node:fs');
const path = require('node:path');

const RACINE = path.join(__dirname, '..');

/** Lit un fichier KEY=VALUE. Ignore les lignes vides et celles commençant par #. */
function lireFichier(chemin) {
  if (!fs.existsSync(chemin)) return {};
  const valeurs = {};
  for (const ligne of fs.readFileSync(chemin, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(ligne);
    if (m) valeurs[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2');
  }
  return valeurs;
}

/** Valeurs pour un mode (« development » ou « production »), après application des priorités. */
function lireEnv(mode) {
  const duShell = Object.fromEntries(
    Object.entries(process.env).filter(([cle]) => /^(APP|PROXY)_/.test(cle)),
  );
  return {
    ...lireFichier(path.join(RACINE, `.env.${mode}`)),
    ...lireFichier(path.join(RACINE, `.env.${mode}.local`)),
    ...duShell,
  };
}

module.exports = { lireEnv, lireFichier, RACINE };
