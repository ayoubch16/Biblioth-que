/**
 * Proxy de `ng serve` (développement uniquement).
 *
 * Les cibles viennent de .env.development (PROXY_BACKEND_CIBLE, PROXY_IA_CIBLE),
 * surchargeables par variable du shell (voir scripts/lire-env.js).
 *
 * /backend → backend FastAPI (évite les problèmes de CORS).
 * /ia      → API Google Gemini. La clé est lue dans la variable d'environnement
 *            GEMINI_API_KEY (ou dans .env.development.local, non versionné) et ajoutée
 *            ici, côté serveur de développement : elle n'est jamais envoyée au navigateur.
 *
 * PowerShell :  $env:GEMINI_API_KEY="votre-cle"; npm start
 * Bash       :  GEMINI_API_KEY=votre-cle npm start
 */
const { lireEnv } = require('./scripts/lire-env');

const env = lireEnv('development');
// Variable du shell en priorité, sinon GEMINI_API_KEY de .env.development.local (non versionné).
const cleGemini = (process.env.GEMINI_API_KEY || env.GEMINI_API_KEY || '').trim();

if (!cleGemini) {
  console.warn(
    '\n[proxy] GEMINI_API_KEY absente : l’assistant et la description automatique seront indisponibles.\n',
  );
}

module.exports = {
  '/backend': {
    target: env.PROXY_BACKEND_CIBLE || 'http://localhost:8000',
    secure: false,
    changeOrigin: true,
    pathRewrite: { '^/backend': '' },
  },
  '/ia': {
    target: env.PROXY_IA_CIBLE || 'https://generativelanguage.googleapis.com',
    secure: true,
    changeOrigin: true,
    pathRewrite: { '^/ia': '' },
    headers: cleGemini ? { 'x-goog-api-key': cleGemini } : {},
  },
};
