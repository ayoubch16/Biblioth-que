# Déploiement du frontend sur Hostinger

Branche : `deploy/hostinger`. La branche `main` garde la configuration locale.

| Élément | Où |
| --- | --- |
| Backend FastAPI | déjà hébergé : `https://biblio.fastapicloud.dev` |
| Frontend (Angular compilé) | hébergement Hostinger (Apache + PHP) |

## Principe

Le backend n'autorise pas le **CORS** : un navigateur sur le domaine Hostinger
ne peut pas l'appeler directement. Sans toucher au backend, le site appelle donc
**son propre domaine**, et un petit script PHP relaie les requêtes :

```
Navigateur ─▶ https://votre-domaine.com/backend/... ─▶ proxy.php ─▶ https://biblio.fastapicloud.dev/...
           ─▶ https://votre-domaine.com/ia/...      ─▶ proxy.php ─▶ API Gemini (+ clé)
           ─▶ toute autre URL                       ─▶ index.html (application Angular)
```

- `public/.htaccess` : redirige `/backend` et `/ia` vers `proxy.php`, et toutes
  les autres URL vers `index.html`. Sans ce fichier, actualiser une page comme
  `/espace/emprunts` donnerait une erreur 404.
- `public/proxy.php` : relaie vers le backend et vers Gemini. Pour l'IA, il
  - n'autorise que les utilisateurs connectés (jeton vérifié auprès du backend) ;
  - n'autorise que les modèles listés dans la configuration ;
  - limite le nombre de requêtes par minute et par adresse IP.
- `bibliotheque-config.php` (hors de `public_html`) : adresse du backend et clé
  Gemini. Modèle : `deploy/bibliotheque-config.example.php`.

Ces deux fichiers sont copiés automatiquement dans le build.

## Étapes

### 1. Construire

```bash
cd frontend
npm install
npm run build
```

Le site est dans `frontend/dist/bibliotheque/browser/`. Ce dossier contient
`index.html`, les fichiers `.js` et `.css`, `.htaccess` et `proxy.php`.

> `.htaccess` commence par un point : il est caché dans l'explorateur Windows.
> Vérifier qu'il est bien envoyé (le gestionnaire de fichiers de Hostinger
> l'affiche).

### 2. Envoyer sur Hostinger

hPanel → **Fichiers** → **Gestionnaire de fichiers** → `public_html` :

1. Vider `public_html` (supprimer le `default.php` de Hostinger).
2. Envoyer **le contenu** de `dist/bibliotheque/browser/`, pas le dossier
   lui-même : `index.html` doit être directement dans `public_html`.

Méthode simple : compresser le contenu en `.zip`, l'envoyer, puis faire
clic droit → **Extraire**.

### 3. Configurer le proxy (une seule fois)

Dans le dossier **parent** de `public_html` (en général
`domains/votre-domaine.com/`), créer `bibliotheque-config.php` à partir de
`deploy/bibliotheque-config.example.php` :

```php
<?php
return [
    'backend_url' => 'https://biblio.fastapicloud.dev',
    'gemini_api_key' => 'votre-cle-gemini',
    'modeles_ia' => ['gemini-flash-lite-latest', 'gemini-flash-latest'],
    'ia_requetes_par_minute' => 30,
];
```

Ce fichier est hors de `public_html` : il ne peut pas être téléchargé depuis le
site. Il est ignoré par git : **ne jamais le versionner**.

Sans ce fichier, le proxy utilise `https://biblio.fastapicloud.dev` et l'IA
reste désactivée.

### 4. Vérifier

| Test | Résultat attendu |
| --- | --- |
| `https://votre-domaine.com/` | page d'accueil |
| `https://votre-domaine.com/catalogue` puis actualiser (F5) | la page se recharge sans 404 |
| `https://votre-domaine.com/backend/catalogue/livres?page=1&taille=1` | du JSON (livres) |
| Connexion, puis assistant de l'espace adhérent | une réponse de l'IA |

Activer aussi le **SSL** (hPanel → Sécurité → SSL) pour avoir `https://`.

## Mettre à jour le site

Sur la branche `deploy/hostinger` : `npm run build`, puis renvoyer le contenu de
`dist/bibliotheque/browser/` dans `public_html`. Le fichier de configuration
n'est pas à renvoyer.

Pour reprendre les nouveautés de `main` : `git checkout deploy/hostinger` puis
`git merge main`.

## Site dans un sous-dossier

Exemple : `https://votre-domaine.com/biblio/`.

1. Dans `src/environments/environment.prod.ts`, mettre `backendUrl: '/biblio/backend'`
   et `iaUrl: '/biblio/ia'`.
2. Construire avec `npx ng build --base-href /biblio/`.
3. Envoyer le contenu dans `public_html/biblio/`. Le fichier de configuration
   va dans `public_html/` (dossier parent du site).

## Problèmes fréquents

| Symptôme | Cause / solution |
| --- | --- |
| 404 en actualisant une page | `.htaccess` absent de `public_html` |
| « Le serveur de la bibliothèque est injoignable » | Backend arrêté, ou `backend_url` faux dans `bibliotheque-config.php` |
| `/backend/...` renvoie `{"detail":"Not Found"}` partout | Mauvaise adresse de backend : tester l'adresse directement dans le navigateur |
| « Clé Gemini absente ou invalide » | `gemini_api_key` vide ou fausse, ou fichier de configuration au mauvais endroit |
| « Requête IA non autorisée » | `iaModele` (environment.prod.ts) absent de `modeles_ia` |
| Page blanche | Contenu envoyé dans un sous-dossier : `index.html` doit être dans `public_html` |
