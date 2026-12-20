/**
 * Proxy de `ng serve` (développement uniquement).
 *
 * /backend → backend FastAPI local (évite les problèmes de CORS).
 * /ia      → API Google Gemini. La clé est lue dans la variable d'environnement
 *            GEMINI_API_KEY et ajoutée ici, côté serveur de développement :
 *            elle n'est jamais envoyée au navigateur ni écrite dans un fichier.
 *
 * PowerShell :  $env:GEMINI_API_KEY="votre-cle"; npm start
 * Bash       :  GEMINI_API_KEY=votre-cle npm start
 */
const cleGemini = process.env.GEMINI_API_KEY?.trim();

if (!cleGemini) {
  console.warn(
    '\n[proxy] GEMINI_API_KEY absente : l’assistant et la description automatique seront indisponibles.\n',
  );
}
/** */
module.exports = {
  '/backend': {
    target: 'http://localhost:8000',
    secure: false,
    changeOrigin: true,
    pathRewrite: { '^/backend': '' },
  },
  '/ia': {
    target: 'https://generativelanguage.googleapis.com',
    secure: true,
    changeOrigin: true,
    pathRewrite: { '^/ia': '' },
    headers: cleGemini ? { 'x-goog-api-key': cleGemini } : {},
  },
};
