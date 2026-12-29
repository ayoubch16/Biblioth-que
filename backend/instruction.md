# Instructions: commandes du backend biblio

Ce fichier liste les commandes utilisées pour le projet, leur rôle, et l'ordre à suivre.
Lancer toutes les commandes depuis le dossier racine du projet (`D:\Dev\Backend\FASTAPI\biblio`).

Ne jamais écrire de mot de passe, de token ou de clé dans ce fichier ou dans le chat.

---

## 1. Installation et lancement local

| Commande | Rôle |
|---|---|
| `uv sync` | Installe les dépendances du projet selon `uv.lock`. À lancer après un clone ou un changement de dépendances. |
| `uv run fastapi dev main.py` | Lance le serveur local avec rechargement automatique. Utilise `.env.dev` (MariaDB local). |
| `uv run fastapi run main.py` | Lance le serveur en mode production (sans rechargement). |

Documentation interactive une fois le serveur lancé : `http://localhost:8000/docs`.

Les lignes `INFO alembic.runtime.migration ...` au démarrage sont normales : les migrations sont vérifiées à chaque lancement. Elles ne signalent pas d'erreur.

---

## 2. Configuration (`APP_ENV`)

| Valeur | Fichier lu | Usage |
|---|---|---|
| (absent) ou `dev` | `.env.dev` | Local |
| `production` | `.env.production` | Copie locale de la production |

- `APP_ENV=production uv run ...` : lance une commande avec la config production (par exemple une migration).
- Les variables d'environnement réelles (celles de FastAPI Cloud) remplacent les valeurs des fichiers.
- Variables importantes :
  - `MYSQL_*` : connexion à la base.
  - `SECRET_KEY` : signe les tokens (obligatoire).
  - `CORS_ORIGINS` : origines autorisées par le navigateur, séparées par des virgules.
  - `SEED_MOCK_DATA` : si `true`, injecte les données de test au démarrage (une seule fois).
  - `MIGRATIONS_AU_DEMARRAGE` : si `true`, applique les migrations au démarrage. Mettre `false` en production (les migrations y sont lancées depuis le poste local, voir section 3).

---

## 3. Migrations (Alembic)

Une migration fait évoluer la structure de la base (tables, colonnes). Elle est appliquée dans l'ordre.

| Commande | Rôle |
|---|---|
| `uv run alembic upgrade head` | Applique toutes les migrations manquantes à la base locale (`.env.dev`). |
| `APP_ENV=production uv run alembic upgrade head` | Applique les migrations à la base de production (TiDB). À lancer depuis le poste local avant ou après un déploiement qui modifie la base. |
| `uv run alembic upgrade head --sql` | Affiche le SQL des migrations sans toucher à la base. |
| `uv run alembic current` | Affiche la révision actuelle de la base. |
| `uv run alembic revision --autogenerate -m "message"` | Crée une nouvelle migration à partir des modèles. Vérifier le fichier généré avant de l'appliquer. |
| `powershell -ExecutionPolicy Bypass -File scripts\migrate.ps1` | Script équivalent pour la base locale : vérifie la connexion puis lance `upgrade head`. |
| `powershell -ExecutionPolicy Bypass -File scripts\migrate.ps1 -AppEnv production` | Même chose pour la production. |

Règles :
- Ne jamais modifier une migration déjà appliquée. En créer une nouvelle.
- Après un changement dans `src/models/`, toujours créer une migration puis l'appliquer.
- En production, `MIGRATIONS_AU_DEMARRAGE` est à `false` : la migration doit être lancée à la main avec `APP_ENV=production uv run alembic upgrade head` avant de déployer le code qui en a besoin.

---

## 4. Premier super administrateur

| Commande | Rôle |
|---|---|
| (automatique) | Au démarrage, si aucun super_admin n'existe, le compte `root@example.ma` est créé avec un mot de passe temporaire affiché une fois dans les logs. |
| `uv run python -m scripts.create_super_admin --email root@example.ma --nom Nom --prenom Prenom` | Création manuelle. Affiche un mot de passe temporaire une seule fois. |

---

## 5. Données de test (mock)

- Fichier : `src/seeds/seed_mock_data.sql` (100 lignes par entité principale).
- Chargement au démarrage : `SEED_MOCK_DATA=true`. Le chargement est fait une seule fois : il est ignoré si le compte `adherent001@mock.biblio.ma` existe déjà.
- Compte de test : `adherent001@mock.biblio.ma` / `password123`.
- Un fichier CSV combiné est dans `scripts/mock_data_toutes_entites.csv`.

En local, si la base est vide, charger les données sans relancer le serveur :

```
APP_ENV=dev uv run python -c "import sys; sys.path.insert(0,'.'); from src.db import engine; from src.services.donnees_mock import semer_donnees_mock; print(semer_donnees_mock(engine))"
```

Remplacer `dev` par `production` pour la production (avec précaution).

---

## 6. Déploiement sur FastAPI Cloud

Application liée : `biblio-2fbe2181` (URL : `https://biblio-2fbe2181.fastapicloud.dev`).
Le lien local est stocké dans `.fastapicloud/cloud.json` (ignoré par git).

| Commande | Rôle |
|---|---|
| `uv run fastapi deploy` | Envoie le code local et déploie la version en ligne. Le déploiement peut s'afficher « Could not confirm deployment status » : vérifier ensuite avec `curl` ou les logs. |
| `uv run fastapi cloud logs` | Affiche les logs de l'application déployée. À utiliser pour voir les erreurs au démarrage. |
| `uv run fastapi cloud env list` | Liste les variables d'environnement de l'application (les secrets sont masqués). |
| `uv run fastapi cloud env set NOM valeur --no-redeploy` | Ajoute ou modifie une variable sans redéployer. Redéployer ensuite avec `fastapi deploy`. |
| `uv run fastapi cloud env set NOM valeur` | Ajoute ou modifie une variable et redéploie automatiquement. |
| `printf '%s' 'valeur' \| uv run fastapi cloud env set MYSQL_PASSWORD --secret --value-stdin --no-redeploy` | Ajoute un secret sans l'écrire dans l'historique de commande. Préférer cette forme pour les mots de passe. |
| `uv run fastapi cloud env delete NOM` | Supprime une variable. |
| `uv run fastapi cloud apps list` | Liste les applications de l'équipe. |
| `uv run fastapi cloud apps create --team-id ID --name biblio --link --path .` | Crée une nouvelle application et la lie au dossier. |
| `uv run fastapi cloud unlink` | Supprime seulement le lien local (`.fastapicloud/cloud.json`). L'application en ligne n'est pas supprimée. |

Vérifier qu'une version répond :

```
curl -s https://biblio-2fbe2181.fastapicloud.dev/docs -o /dev/null -w "%{http_code}\n"
```

Un code `200` signifie que l'application démarre. Un `404` ou une réponse vide signifie qu'elle démarre encore, ou qu'elle est en erreur : regarder `uv run fastapi cloud logs`.

### Variables de production attendues

`SECRET_KEY` (secret), `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD` (secret), `MYSQL_DATABASE`, `MYSQL_SSL=true`, `CORS_ORIGINS=https://devchoukri.com`, `SEED_MOCK_DATA`, `MIGRATIONS_AU_DEMARRAGE=false`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `REFRESH_TOKEN_EXPIRE_DAYS`.

---

## 7. Déploiement automatique (GitHub Actions)

Fichier : `.github/workflows/deploy.yml`. Il se lance à chaque `push` sur la branche `deploy`.

Il a besoin de deux secrets dans l'environnement GitHub `production` : `FASTAPI_CLOUD_TOKEN` et `FASTAPI_CLOUD_APP_ID`. Les ajouter dans GitHub (Settings > Environments > production), jamais dans le code.

Note : GitHub Actions ne lit pas les variables de FastAPI Cloud. Les variables de base de données doivent être sur FastAPI Cloud.

---

## 8. Git

| Commande | Rôle |
|---|---|
| `git status` | Voir les fichiers modifiés. |
| `git add <fichiers>` | Préparer des fichiers pour un commit. Ne pas ajouter les `.env.*`. |
| `git commit -m "message"` | Enregistrer les changements. |
| `git push origin HEAD:deploy` | Envoyer vers la branche `deploy`. **Déclenche un déploiement en production.** |

---

## 9. Procédure recommandée pour un changement en production

1. Tester en local : `uv run fastapi dev main.py`.
2. Si le modèle a changé : `uv run alembic revision --autogenerate -m "..."`, vérifier le fichier, puis `uv run alembic upgrade head` en local.
3. Appliquer la migration en production : `APP_ENV=production uv run alembic upgrade head`.
4. Déployer : `uv run fastapi deploy` (ou `git push origin HEAD:deploy` si GitHub Actions est actif).
5. Vérifier : `curl` sur `/docs`, puis `uv run fastapi cloud logs` en cas de problème.

---

## 10. Dépannage

| Symptôme | Cause probable | Action |
|---|---|---|
| `Access denied ... (1105)` au démarrage | Mauvais identifiants TiDB sur FastAPI Cloud | Vérifier `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_HOST`, `MYSQL_SSL=true`. |
| `Table 'biblio.utilisateur' doesn't exist` | Base vide, migrations non appliquées | `uv run alembic upgrade head` (local) ou `APP_ENV=production uv run alembic upgrade head` (production). |
| `TypeError ... unexpected keyword argument` | Code et appels désynchronisés | Vérifier les signatures dans `src/services/`. |
| Démarrage bloqué après `Will assume non-transactional DDL` | Requête en attente côté base ou réseau | Mettre `MIGRATIONS_AU_DEMARRAGE=false` et lancer la migration depuis le poste local. |
| Erreur CORS dans le navigateur | `CORS_ORIGINS` ne contient pas l'origine du front | Mettre à jour `CORS_ORIGINS` sur FastAPI Cloud. |
| `404` sur l'URL en ligne | Application pas encore démarrée, ou erreur au démarrage | Attendre, puis `uv run fastapi cloud logs`. |
