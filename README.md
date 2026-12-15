# Bibliothèque — système de gestion de bibliothèque

Projet universitaire en monorepo :

| Dossier | Contenu | Port |
| --- | --- | --- |
| [`backend/`](backend) | API REST FastAPI + MySQL (SQLAlchemy, Alembic, JWT) | 8000 |
| [`frontend/`](frontend) | Application Angular 22 « Ex Libris » | 4200 |

Le frontend appelle le backend via le proxy de `ng serve` (`/backend` →
`http://localhost:8000`) : il n'y a rien à configurer côté CORS en développement.

---

## 1. Prérequis

| Outil | Version | Vérifier |
| --- | --- | --- |
| Python | **3.13** | `python --version` |
| [uv](https://docs.astral.sh/uv/) | récent | `uv --version` |
| MySQL | 8.0 (ou MariaDB 10.4+) | `mysql --version` |
| Node.js | **22.12 ou plus** (Angular 22 ne fonctionne pas avec Node 18/20) | `node -v` |
| npm | 10 ou plus | `npm -v` |

Installer uv sous Windows : `powershell -c "irm https://astral.sh/uv/install.ps1 | iex"`

---

## 2. Base de données (une seule fois)

```bash
cd backend
mysql -u root -p < scripts/setup_database.sql      # crée la base « biblio »
```

Adapter ensuite `backend/.env` à votre MySQL, en particulier le mot de passe de
`root` s'il en a un :

```ini
DATABASE_URL=mysql+pymysql://root:MOT_DE_PASSE@localhost:3306/biblio?charset=utf8mb4
SECRET_KEY=...
ACCESS_TOKEN_EXPIRE_MINUTES=60
REFRESH_TOKEN_EXPIRE_DAYS=7
```

---

## 3. Backend

```bash
cd backend
uv sync                          # crée .venv et installe les dépendances
uv run alembic upgrade head      # crée les tables
uv run python -m scripts.create_super_admin --email root@exlibris.ma --nom Admin --prenom Super
```

La dernière commande affiche un **mot de passe temporaire** (une seule fois) :
le noter.

> **MySQL antérieur à 8.0.19** (ex. 8.0.17 fourni avec AppServ) : la migration
> `d63af98486b5_add_super_admin_role` échoue sur `DROP CONSTRAINT`. Appliquer
> son contenu à la main puis reprendre :
>
> ```bash
> mysql -u root -p biblio -e "ALTER TABLE utilisateur DROP CHECK role; ALTER TABLE utilisateur ADD CONSTRAINT role CHECK (role IN ('super_admin','admin','adherent'));"
> uv run alembic stamp d63af98486b5
> uv run alembic upgrade head
> ```

Lancer l'API :

```bash
uv run fastapi dev main.py
```

→ http://localhost:8000 — documentation interactive : http://localhost:8000/docs

---

## 4. Frontend

Dans un **second terminal** (le backend doit rester lancé) :

```bash
cd frontend
npm install      # une seule fois
npm start
```

→ **http://localhost:4200**

**Avec l'IA (facultatif)** : l'assistant des adhérents et la description
automatique des livres utilisent Google Gemini (gratuit). Créer une clé sur
https://aistudio.google.com puis lancer le frontend ainsi :

```powershell
$env:GEMINI_API_KEY="votre-cle"; npm start
```

Ne jamais écrire cette clé dans un fichier du dépôt. Détails :
[frontend/docs/IA.md](frontend/docs/IA.md).

---

## 5. Données de démonstration (facultatif)

Sur une base **vide**, backend lancé, avec le mot de passe temporaire du super
administrateur (étape 3) :

```bash
cd frontend
python scripts/seed-backend.py src/assets/mock/db.json root@exlibris.ma MOT_DE_PASSE_TEMPORAIRE
```

Le script passe par l'API et crée 30 livres, 60 exemplaires, 10 comptes, des
emprunts (dont certains en retard), des amendes, des réservations et des
commandes. Il prend quelques minutes.

Comptes créés, tous avec le mot de passe **`password123`** :

| Rôle | E-mail |
| --- | --- |
| Super administrateur (seul à pouvoir créer des administrateurs) | `root@exlibris.ma` |
| Administrateur | `admin@exlibris.ma` |
| Adhérent | `adherent@exlibris.ma` |
| Adhérent désactivé (connexion refusée) | `lucas.moreau@mail.com` |

Sans ce script, se connecter avec `root@exlibris.ma` et le mot de passe
temporaire : l'application demande d'abord d'en choisir un nouveau.

---

## 6. Frontend seul (sans backend)

Le frontend contient un faux backend complet, pratique pour une démonstration
sans MySQL : passer `useMock: true` dans
`frontend/src/environments/environment.ts`, puis `npm start`. La page de
connexion propose alors des comptes de démonstration.

---

## Problèmes fréquents

| Symptôme | Cause / solution |
| --- | --- |
| « Le serveur de la bibliothèque est injoignable » | Le backend n'est pas lancé sur le port 8000 |
| Backend : `Access denied for user 'root'` | Mot de passe MySQL absent ou faux dans `DATABASE_URL` (`backend/.env`) |
| Backend : `Unknown database 'biblio'` | Étape 2 non faite |
| `npm start` échoue dès le démarrage | Node.js trop ancien : installer Node 22 |
| « Clé Gemini absente ou invalide » | Relancer `npm start` avec `GEMINI_API_KEY` (voir section 4) |
| `Port 4200 is already in use` | Un `npm start` tourne déjà : le fermer ou utiliser `npm start -- --port 4300` |

---

## Documentation

- [frontend/README.md](frontend/README.md) — fonctionnalités, architecture, scripts npm
- [frontend/docs/BACKEND.md](frontend/docs/BACKEND.md) — comment le frontend se branche sur l'API
- [frontend/docs/DEPLOIEMENT.md](frontend/docs/DEPLOIEMENT.md) — mise en ligne du frontend sur Hostinger (branche deploy/hostinger)
- [frontend/docs/IA.md](frontend/docs/IA.md) — assistant et description automatique (Gemini)
- [frontend/docs/API.md](frontend/docs/API.md) — contrat d'API attendu par le frontend
- [backend/docs/](backend/docs) — documentation de l'API et collection Postman
