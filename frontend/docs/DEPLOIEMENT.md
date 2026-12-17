# Déploiement du frontend sur Hostinger

Branche : `deploy/hostinger`. La branche `main` garde la configuration locale.

| Élément | Où |
| --- | --- |
| Backend FastAPI | déjà hébergé : `https://biblio-e5d1f12b.fastapicloud.dev` |
| Frontend (Angular compilé) | Hostinger, dans le sous-dossier **/biblio/** : `https://devchoukri.com/biblio/` |

## Principe

Le backend n'autorise pas le **CORS** : un navigateur sur le domaine Hostinger
ne peut pas l'appeler directement. Sans toucher au backend, le site appelle donc
**son propre domaine**, et un petit script PHP relaie les requêtes :

```
Navigateur ─▶ https://devchoukri.com/biblio/backend/... ─▶ proxy.php ─▶ https://biblio-e5d1f12b.fastapicloud.dev/...
           ─▶ https://devchoukri.com/biblio/ia/...      ─▶ proxy.php ─▶ API Gemini (+ clé)
           ─▶ toute autre URL sous /biblio/            ─▶ index.html (application Angular)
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

Le sous-dossier `/biblio/` est réglé à deux endroits, à modifier ensemble pour en changer :

| Fichier | Valeur |
| --- | --- |
| `angular.json` → configuration `production` | `"baseHref": "/biblio/"` |
| `src/environments/environment.prod.ts` | `backendUrl: '/biblio/backend'`, `iaUrl: '/biblio/ia'` |

Sans le bon `baseHref`, le navigateur cherche les fichiers JavaScript à la racine du
domaine : la page reste vide (seulement la couleur de fond).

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

hPanel → **Fichiers** → **Gestionnaire de fichiers** → `public_html/biblio/` :

1. Vider `public_html/biblio/` (anciens fichiers du site).
2. Envoyer **le contenu** de `dist/bibliotheque/browser/`, pas le dossier
   lui-même : `index.html` doit être directement dans `public_html/biblio/`.

Méthode simple : compresser le contenu en `.zip`, l'envoyer, puis faire
clic droit → **Extraire**.

### 3. Configurer le proxy (une seule fois)

À côté de `public_html` (dossier `domains/devchoukri.com/`, **pas** dans
`public_html` ni dans `biblio`), créer `bibliotheque-config.php` à partir de
`deploy/bibliotheque-config.example.php` :

```php
<?php
return [
    'backend_url' => 'https://biblio-e5d1f12b.fastapicloud.dev',
    'gemini_api_key' => 'votre-cle-gemini',
    'modeles_ia' => ['gemini-flash-lite-latest', 'gemini-flash-latest'],
    'ia_requetes_par_minute' => 30,
];
```

Ce fichier est hors de `public_html` : il ne peut pas être téléchargé depuis le
site. Il est ignoré par git : **ne jamais le versionner**.

Sans ce fichier, le proxy utilise `https://biblio-e5d1f12b.fastapicloud.dev` et l'IA
reste désactivée.

### 4. Vérifier

| Test | Résultat attendu |
| --- | --- |
| `https://devchoukri.com/biblio/` | page d'accueil |
| `https://devchoukri.com/biblio/catalogue` puis actualiser (F5) | la page se recharge sans 404 |
| `https://devchoukri.com/biblio/backend/catalogue/livres?page=1&taille=1` | du JSON (livres) |
| Connexion, puis assistant de l'espace adhérent | une réponse de l'IA |

Activer aussi le **SSL** (hPanel → Sécurité → SSL) pour avoir `https://`.

## Données de démonstration (test)

`deploy/donnees-demo.sql` remplit la base MySQL du backend avec le jeu de démo :
30 livres, 60 exemplaires, 25 emprunts, amendes, réservations, commandes et
11 comptes (mot de passe **password123** pour tous : `root@exlibris.ma`
super_admin, `admin@exlibris.ma`, `adherent@exlibris.ma`…).

- À exécuter **une fois**, après les migrations Alembic (les tables doivent exister).
- ⚠ Il **vide d'abord toutes les tables** (comptes compris) : uniquement pour une
  base de test.
- Exemple : `mysql -u UTILISATEUR -p --default-character-set=utf8mb4 NOM_BASE < donnees-demo.sql`
  (ou onglet « Importer » de phpMyAdmin / l'outil SQL de l'hébergeur).

## Mettre à jour le site

### Automatiquement (GitHub Actions)

Chaque push sur `deploy/hostinger` qui modifie `frontend/` lance le workflow
`.github/workflows/deploy-front.yml` : tests, build, puis envoi par FTP dans
`public_html/biblio/`. Le suivi se fait dans l'onglet **Actions** du dépôt GitHub ;
le workflow peut aussi être relancé à la main (« Run workflow »).

À configurer une seule fois dans GitHub, *Settings → Secrets and variables → Actions* :

| Secret | Valeur (hPanel → Fichiers → Comptes FTP) |
|---|---|
| `FTP_SERVER` | hôte FTP, ex. `ftp.devchoukri.com` |
| `FTP_USERNAME` | utilisateur FTP |
| `FTP_PASSWORD` | mot de passe FTP |
| `FTP_SERVER_DIR` | dossier du site vu depuis la racine FTP, terminé par `/`, ex. `domains/devchoukri.com/public_html/biblio/` ou `public_html/biblio/` |

Pour trouver `FTP_SERVER_DIR`, se connecter en FTP (FileZilla) avec ces identifiants
et noter le chemin du dossier `biblio`. Tant que `FTP_SERVER` est absent, le workflow
fait le build sans rien envoyer.

Le premier envoi transfère tout ; les suivants n'envoient que les fichiers modifiés
(liste tenue dans `.ftp-deploy-sync-state.json`, que le `.htaccess` refuse de servir).
`bibliotheque-config.php` étant hors de `public_html`, il n'est jamais touché.

### À la main

Sur la branche `deploy/hostinger` : `npm run build`, puis renvoyer le contenu de
`dist/bibliotheque/browser/` dans `public_html/biblio/`. Le fichier de configuration
n'est pas à renvoyer.

Pour reprendre les nouveautés de `main` : `git checkout deploy/hostinger` puis
`git merge main`.

## Changer de dossier

Pour un autre sous-dossier (ou la racine du domaine : `/`, `/backend`, `/ia`),
modifier `baseHref` dans angular.json et `backendUrl` / `iaUrl` dans
environment.prod.ts, puis reconstruire. Le fichier de configuration reste à côté
de `public_html` : proxy.php le cherche dans le premier dossier hors du site.

## Problèmes fréquents

| Symptôme | Cause / solution |
| --- | --- |
| 404 en actualisant une page | `.htaccess` absent de `public_html` |
| « Le serveur de la bibliothèque est injoignable » | Backend arrêté, ou `backend_url` faux dans `bibliotheque-config.php` |
| `/backend/...` renvoie `{"detail":"Not Found"}` partout | Mauvaise adresse de backend : tester l'adresse directement dans le navigateur |
| « Clé Gemini absente ou invalide » | `gemini_api_key` vide ou fausse, ou fichier de configuration au mauvais endroit |
| « Requête IA non autorisée » | `iaModele` (environment.prod.ts) absent de `modeles_ia` |
| Page vide (seulement la couleur de fond) | `baseHref` différent du dossier réel du site, ou `index.html` pas directement dans `public_html/biblio/` |
