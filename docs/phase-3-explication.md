# Phase 3 · Développement — Explication détaillée

> Document de présentation de la **Phase 3** (fichier source : `Downloads/phase-3.pptx`, 13 diapositives).
> Chaque affirmation de la présentation a été recoupée avec le code du dépôt `backend/` et `frontend/`.
> Les renvois `fichier:ligne` pointent vers le code réel.

---

## 1. En une phrase

**Ex Libris** est une application de bibliothèque en trois couches : un **frontend Angular 22** hébergé sur **Hostinger**, une **API REST FastAPI** hébergée sur **FastAPI Cloud**, et une **base MySQL** hébergée sur **TiDB Cloud**. Le navigateur ne parle qu'au frontend, le frontend ne parle qu'à l'API, et seule l'API accède à la base.

---

## 2. Vue d'ensemble (diapositive 2)

```
Navigateur ──HTTPS/JSON──▶ Frontend (Hostinger, Angular 22)
                                   │
                                   │ HTTPS / JSON  (Bearer JWT)
                                   ▼
                           Backend (FastAPI Cloud)
                           76 endpoints · règles métier · sécurité JWT
                                   │
                                   │ SQL (SQLAlchemy + PyMySQL)
                                   ▼
                           Base (TiDB Cloud, protocole MySQL)
                           15 entités · schéma versionné Alembic
```

**Règle clé** : aucune couche ne saute l'autre. Le navigateur n'a jamais accès à la base ; l'API est la seule porte d'entrée et applique toutes les règles métier et de sécurité.

| Couche | Hébergement | Technologie | Rôle |
|---|---|---|---|
| Frontend | Hostinger | Angular 22, Angular Material, RxJS, TypeScript | Écrans, saisies, appels HTTP |
| Backend | FastAPI Cloud | FastAPI, SQLAlchemy 2, Pydantic, Alembic, PyJWT | API REST, règles métier, sécurité |
| Base | TiDB Cloud | MySQL (compatible), pilote PyMySQL | Stockage persistant |

---

## 3. Explication diapositive par diapositive

### Diapositive 1 — Titre
« Phase 3 · Développement — Ex Libris : architecture et déploiement ». Elle annonce la répartition des hébergements : frontend, API et base sur trois services distincts.

### Diapositive 2 — Vue d'ensemble
Présente les trois couches et la règle « une seule API, une seule porte vers la base ». Les chiffres annoncés (76 endpoints, 15 entités) sont détaillés plus loin et vérifiés en section 5.

### Diapositive 3 — Couche 1 · Frontend : organisation par espaces

**Socle technique.** Le frontend ne parle pas directement à l'API : il passe par une chaîne de traitement dans `frontend/src/app/app.config.ts`, dans cet ordre :

1. `authInterceptor` — ajoute le jeton JWT (`Authorization: Bearer …`) ;
2. `errorInterceptor` — affiche les erreurs globales (snackbar) et gère le 401 ;
3. un **adaptateur** choisi selon `environment.useMock` :
   - `core/mock/` : serveur factice en mémoire, utile sans backend ;
   - `core/backend/` : adaptateur qui traduit le contrat du frontend vers les vraies routes FastAPI (chargé de façon paresseuse, `import('./backend-server')`).

Les services métier (un par ressource : `livre`, `emprunt`, `amende`, `panier`, `commande`, `reservation`, `utilisateur`, `stats`, `auth`…) vivent dans `frontend/src/app/core/services/`.

**Cinq espaces** — chacun a son lot de routes lazy-loaded (38 routes `loadComponent`/`loadChildren` au total) :

| Espace | Dossier | Public visé |
|---|---|---|
| Public | `features/public/` | Visiteur non connecté (catalogue, accueil) |
| Authentification | `features/auth/` | Connexion, inscription |
| Catalogue | `features/catalogue/` | Détail d'un livre, recherche |
| Adhérent | `features/adherent/` (`/espace`) | Emprunts, réservations, amendes, panier, favoris |
| Administration | `features/admin/` (`/admin`) | Gestion du catalogue, des prêts, des adhérents |

**Mise en page.** Trois coques (`layout/`) : publique, adhérent et administration. La navigation s'adapte au rôle.

**Composants.** Carte et couverture de livre, étagère, statistiques, graphiques, dialogues de confirmation.

**Assistant IA.** Lecture seule, propulsé par **Gemini**. Le navigateur n'envoie jamais la clé : `frontend/proxy.conf.js` transmet `/ia` vers l'API Gemini en ajoutant la clé côté serveur (la clé vient de la variable d'environnement `GEMINI_API_KEY`). Ce proxy n'existe qu'avec `ng serve` ; la mise en production exige un reverse proxy équivalent.

**Bibliothèques listées** : Angular 22 (`@angular/core ^22.3.0`), Angular Material (`^22.3.2`), RxJS (`~7.8.0`), TypeScript (`~6.0.2`), i18n.

### Diapositive 4 — L'assistant IA selon le rôle

L'assistant change de comportement selon le rôle de l'utilisateur :

| Rôle | Ce qu'il peut faire | Ce qu'il ne peut pas faire |
|---|---|---|
| **Visiteur** (non connecté) | Chercher un livre, ses détails, les genres, un auteur, les ventes en ligne | Accéder à un compte : il renvoie vers `/connexion` ou `/inscription` |
| **Adhérent** (connecté) | Consulter le catalogue, ses emprunts, ses réservations, ses amendes | Réserver, prolonger ou payer : il indique la page ou le comptoir à suivre |
| **Administrateur** | Générer une **proposition** de fiche livre (titre, auteurs, ISBN, éditeur, année) : description de 3 à 5 phrases sans révéler la fin, catégorie existante, indicateur « livre connu », note de vérification si le livre est inconnu | Enregistrer : l'administrateur relit et décide seul. Aucune intrigue inventée |

Les questions suggérées (5 sur 9 pour le visiteur) sont des phrases-types, par exemple « Combien coûte un retard ? ».

### Diapositive 5 — Changer de langue : français et arabe

L'application est **bilingue français / arabe** (`fr` et `ar`). Les textes d'erreur côté backend sont traduits dans `backend/src/core/i18n.py` (par exemple « Ce livre n'a pas de prix de vente » → « ليس لهذا الكتاب سعر بيع »). Le frontend gère la bascule de langue ; les deux captures d'écran de la diapositive (interface FR et AR) sont à insérer à la place des emplacements réservés.

### Diapositive 6 — Material, RxJS, signals, TypeScript

- **Angular Material** : composants prêts à l'emploi (boutons, tableaux, dialogues, formulaires), thème Material 3.
- **RxJS** : appels HTTP, recherche avec *debounce*, annulation avec `switchMap`, mise en cache avec `shareReplay`.
- **Signals** : état global (session utilisateur, panier). Une vue qui lit un signal se met à jour automatiquement.
- **TypeScript** : les modèles (livre, emprunt…) et les réponses de l'API sont typés et vérifiés à la compilation. Le projet utilise des composants *standalone*, `OnPush`, la nouvelle syntaxe de contrôle (`@if`, `@for`) et `inject()`.

### Diapositive 7 — Couche 2 · Backend : API en couches

Le backend suit une architecture en couches, règle explicite du projet : **routers → services → modèles**, les schémas Pydantic servant de contrat d'entrée/sortie.

1. **Routers** (`backend/src/routers/`) — reçoivent les requêtes HTTP, séparés en `public/` (sans jeton) et `private/` (jeton requis, appliqué sur tout le routeur).
2. **Services** (`backend/src/services/`) — appliquent les règles métier : exemplaire disponible avant un prêt, pas de double réservation active, un seul panier actif par adhérent.
3. **Schémas et modèles** — Pydantic (`src/schemas/`) valide entrées et sorties ; SQLAlchemy (`src/models/`) décrit les 15 entités.
4. **Accès aux données** — `get_db` ouvre **une session par requête** et la ferme en fin de requête (`backend/src/db/__init__.py`). Le moteur est créé avec `pool_pre_ping=True`, qui vérifie chaque connexion avant usage : utile pour une base distante.

**Transversal :**
- `core/` : configuration lue depuis `.env` (`src/core/config.py`), sécurité JWT et bcrypt (`security.py`), rôles (`roles.py`) ;
- `dependencies.py` : vérifie le jeton et le rôle avant chaque route protégée ;
- `main.py` : assemble les routeurs et exécute, au démarrage, les migrations, la création du super administrateur initial et les jeux de données factices ;
- **Alembic** : versionne le schéma.

**Gestion des erreurs** : les services lèvent de petites exceptions métier (`ExemplaireIndisponible`, `EmpruntTermine`, `PanierActifExistant`…) que le routeur traduit en codes HTTP : **409** pour un conflit d'état, **422** pour une référence inconnue, **404** pour « introuvable ou non visible ». Un enregistrement qu'un utilisateur n'a pas le droit de voir renvoie **404**, jamais 403, pour ne pas révéler son existence.

### Diapositive 8 — Bibliothèques principales du backend

| Bibliothèque | Rôle dans le projet |
|---|---|
| **FastAPI** | Déclare les routes, valide les entrées, génère la doc OpenAPI (`/docs`) |
| **Pydantic** | Décrit les données échangées ; `EmailStr` (via `email-validator`) contrôle le format des e-mails |
| **SQLAlchemy 2** | ORM : relie les 15 classes Python aux tables MySQL |
| **Alembic** | Migrations de schéma (voir diapositive 10) |
| **PyMySQL** | Pilote qui permet à SQLAlchemy de parler le protocole MySQL |
| **PyJWT** | Signe et lit les jetons JWT en **HS256** |
| **bcrypt** | Hachage des mots de passe avec sel ; limite connue de bcrypt : 72 octets |
| **pydantic-settings** | Lit `DATABASE_URL`, `SECRET_KEY` et les durées depuis l'environnement et `.env` |

Gestionnaire de dépendances : **uv** (Python 3.13, fichier `pyproject.toml` et `uv.lock`).

### Diapositive 9 — Sécurité : jeton JWT et chaîne de contrôles

Chaque route protégée passe par une **chaîne de dépendances FastAPI** (`backend/dependencies.py`) :

| Étape | Alias | Ce qui est vérifié | Code |
|---|---|---|---|
| 1. Jeton valide | `CurrentUser` | Signature HS256, type `access`, compte existant **et actif** ; sinon 401 | `get_current_user` |
| 2. Mot de passe changé | `ActiveUser` | Bloque tant qu'un mot de passe temporaire n'a pas été remplacé ; sinon 403 | `get_current_active_user` |
| 3. Rôle admin | `AdminUser` | Rôle `admin` ou `super_admin` ; sinon 403 | `require_admin` |
| 4. Super admin | `SuperAdminUser` | Rôle `super_admin` uniquement (création des comptes administrateurs) ; sinon 403 | `require_super_admin` |

**Mots de passe** : hachés avec bcrypt ; la base ne contient jamais de mot de passe en clair.

**Durées** (`backend/src/core/config.py`) :
- jeton d'accès : **15 minutes** (`ACCESS_TOKEN_EXPIRE_MINUTES = 15`) ;
- jeton de rafraîchissement : **7 jours** (`REFRESH_TOKEN_EXPIRE_DAYS = 7`), stocké **uniquement sous forme de hachage SHA-256** (table `jeton_rafraichissement`).

Ces durées sont réglables dans `.env`.

**Rôles** (`src/core/roles.py`) : `adherent`, `admin`, `super_admin`.
- le **super admin** voit adhérents et administrateurs ;
- l'**admin** ne voit que les adhérents ;
- un **adhérent** ne voit que ses propres données.

### Diapositive 10 — TiDB Cloud : le protocole MySQL

- **TiDB Cloud** parle le protocole MySQL : SQLAlchemy et PyMySQL restent **inchangés**. Seule la variable `DATABASE_URL` change, pour pointer vers TiDB.
- Les **environnements** : MySQL local en développement, TiDB Cloud en ligne.
- Les **4 migrations** annoncées sont : *initial*, *jetons de rafraîchissement*, *favoris*, *rôle super_admin*. Le dépôt contient en réalité **5 fichiers de migration** : la cinquième, `b7c2e9d4a1f3_noms_bilingues_fr_ar.py`, ajoute les noms bilingues français/arabe (voir section 5).
- Les **contraintes CHECK** des énumérations sont définies dans le schéma (`CheckConstraint`, par exemple `montant >= 0` sur les amendes et `prix_vente >= 0` sur les livres).
- **Point d'attention TLS** : la présentation indique qu'il faut ajouter un paramètre SSL. Le code le prévoit déjà : `MYSQL_SSL` (par défaut `False`) active `connect_args={"ssl": {}}` dans `backend/src/db/__init__.py`. Il suffit donc de passer `MYSQL_SSL=true` dans l'environnement de production puis de tester la connexion.

**Diapositive 12 (capture)** : c'est une capture de la console SQL de TiDB Cloud sur la base `biblio`, avec la table `utilisateur` ouverte. La capture montre des **hachages de mots de passe et des adresses e-mail réelles** : il vaut mieux la remplacer par une capture de la structure des tables avant toute diffusion.

### Diapositive 11 — Les 15 entités, par domaine

Les entités sont définies dans `backend/src/models/` (une classe par fichier, `__tablename__` vérifié).

**Catalogue (5 entités)**

| Entité (table) | Rôle | Particularité |
|---|---|---|
| `livre` | Titre, ISBN, année, description | Relié à ses auteurs et à son éditeur ; `prix_vente` nullable, contrainte `>= 0` |
| `auteur` | Auteur | Relation **plusieurs-à-plusieurs** avec les livres via la table d'association `livre_auteur` |
| `editeur` | Maison d'édition | Facultative pour un livre |
| `categorie` | Genre du livre | Choisi parmi les catégories existantes |
| `exemplaire` | Copie physique | Identifiée par un code-barres, avec un état et un statut |

**Adhérents et prêts (5 entités)**

| Entité (table) | Rôle | Particularité |
|---|---|---|
| `utilisateur` | Compte adhérent, admin ou super admin | Porte le rôle, `actif`, `doit_changer_mot_de_passe` |
| `emprunt` | Prêt d'un exemplaire | Date d'emprunt, date de retour prévue, date de retour effective |
| `amende` | Pénalité liée à un emprunt | `montant` en `Numeric(8,2)`, contrainte `>= 0` |
| `reservation` | Réservation d'un livre | Avec un statut |
| `favori` | Livre mis en favori | **Une seule ligne par utilisateur et par livre** |

**Achats et sécurité (5 entités)**

| Entité (table) | Rôle | Particularité |
|---|---|---|
| `panier` | Panier d'un utilisateur | **Un seul panier actif par adhérent** (`PanierActifExistant`) |
| `ligne_panier` | Livre, quantité, type d'action | Dans le panier |
| `commande` | Commande validée | Statut et `montant_total >= 0` |
| `ligne_commande` | Livre, quantité, **prix unitaire figé** | Le prix est copié au moment de l'achat, pour rester juste si le prix du livre change |
| `jeton_rafraichissement` | Jeton de session | Seul le hachage SHA-256 est stocké |

**Règles métier associées** (documentées dans `backend/CLAUDE.md` et reprises côté frontend) :
- un prêt dure **28 jours** (`DUREE_EMPRUNT_JOURS = 28`, `frontend/src/app/core/config/app.constants.ts`) ;
- chaque jour de retard coûte **5 DH** (`AMENDE_PAR_JOUR = 5`), créant une ligne `amende` ;
- un compte désactivé (`actif = false`) ne peut ni se connecter ni emprunter ;
- un exemplaire indisponible empêche le prêt (409).

### Diapositive 13 — Bilan

| Indicateur | Valeur annoncée | Vérification |
|---|---|---|
| Hébergements | 3 (Hostinger, FastAPI Cloud, TiDB Cloud) | Confirmé |
| Endpoints HTTP | 76, publics et privés | **Confirmé** : 68 privés + 7 publics + `GET /` dans `main.py` = 76 |
| Entités SQLAlchemy | 15 | **Confirmé** (15 `__tablename__`) |
| Migrations Alembic | 4 | **Écart** : 5 fichiers dans `backend/alembic/versions/` (voir section 5) |
| Espaces frontend | 5 (public, auth, catalogue, adhérent, admin) | **Confirmé** (5 dossiers dans `features/`) |

La diapositive 13 reprend le schéma d'architecture de la diapositive 2 et résume les **quatre points à valider** avant la mise en ligne (voir section 6).

---

## 4. Flux d'une requête, de bout en bout

Exemple : un adhérent réserve un livre.

1. **Navigateur** : l'adhérent clique sur « Réserver » dans `/espace`.
2. **Frontend** : le service `reservation.service.ts` envoie `POST` avec `Authorization: Bearer <jeton>` ; `authInterceptor` ajoute le jeton, `errorInterceptor` gère les erreurs.
3. **Backend, routeur** : la route `reservations.py` (routeur `private`) exige `ActiveUser` ; la chaîne de dépendances vérifie le jeton (15 min), l'activité du compte et l'absence de changement de mot de passe en attente.
4. **Backend, service** : `services/reservation.py` vérifie qu'il n'existe pas déjà une réservation active pour ce livre (sinon conflit).
5. **Base** : la session `get_db` écrit la ligne `reservation`, puis `commit`.
6. **Retour** : la réponse est validée par un schéma Pydantic, puis affichée au frontend ; en cas d'erreur, le routeur renvoie 409 ou 422 avec un message traduit.

---

## 5. Écarts et corrections relevés entre la présentation et le code

| # | Où | Ce que dit la présentation | Ce que contient le dépôt | Action proposée |
|---|---|---|---|---|
| 1 | Diapo 10, 13 | « 4 migrations Alembic » | **5** fichiers : initial, refresh tokens, favoris, super_admin, noms bilingues FR/AR | Corriger le chiffre en **5** |
| 2 | Diapo 10 | Il faut ajouter un paramètre SSL au `DATABASE_URL` | Le flag `MYSQL_SSL` existe déjà et active le TLS via `connect_args` | Mettre `MYSQL_SSL=true` en production et tester |
| 3 | Diapo 12 | Capture de la base avec données réelles | Affiche des hachages et des e-mails | Remplacer par une capture de la structure des tables |
| 4 | Diapo 9, 10 | Super admin initial | `main.py` crée le compte `root@example.ma`, alors que les scripts et captures utilisent `root@exlibris.ma` | Harmoniser l'adresse, sinon le compte attendu n'existe pas |
| 5 | Diapo 7 | Libellé « Al » dans la liste des bibliothèques | Coquille : « Alembic » | Corriger le libellé |
| 6 | Diapo 2, 7 | Accès à la base uniquement par l'API | Vrai pour l'application ; la console TiDB de la diapo 12 est un accès d'administration distinct | Préciser que l'accès console est réservé à l'administrateur |

---

## 6. Points à valider avant la mise en ligne

Les quatre points de la diapositive 13 se traduisent ainsi :

1. **Connexion TLS vers TiDB Cloud** : activer `MYSQL_SSL=true` et vérifier le démarrage de l'API (`pool_pre_ping` détecte les coupures).
2. **Migrations** : vérifier que les 5 migrations s'appliquent dans l'ordre sur une base vierge (`uv run alembic upgrade head`) ; le démarrage les applique si `MIGRATIONS_AU_DEMARRAGE=true`.
3. **Compte super admin** : confirmer l'e-mail créé au démarrage et changer le mot de passe temporaire affiché dans les logs dès la première connexion.
4. **Proxy IA et CORS** : le proxy Gemini n'existe qu'avec `ng serve` ; en production, prévoir un reverse proxy équivalent. Vérifier aussi `CORS_ORIGINS` pour le domaine Hostinger.

---

## 7. Configuration de l'environnement (rappel)

| Variable | Côté | Rôle |
|---|---|---|
| `DATABASE_URL` | Backend | Chaîne de connexion MySQL / TiDB |
| `SECRET_KEY` | Backend | Signature HS256 des jetons |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Backend | Durée du jeton d'accès (défaut 15) |
| `REFRESH_TOKEN_EXPIRE_DAYS` | Backend | Durée du jeton de rafraîchissement (défaut 7) |
| `MYSQL_SSL` | Backend | Active le TLS vers la base (défaut `false`) |
| `MIGRATIONS_AU_DEMARRAGE` | Backend | Applique Alembic au démarrage (défaut `true`) |
| `CORS_ORIGINS` | Backend | Origines autorisées (domaine du frontend) |
| `GEMINI_API_KEY` | Frontend (dev) | Clé du proxy IA, lue par `proxy.conf.js`, jamais écrite dans un fichier |
| `useMock` | Frontend | `true` = fonctionne sans backend |

---

## 8. Glossaire

- **JWT (JSON Web Token)** : jeton signé qui identifie l'utilisateur à chaque requête.
- **Jeton d'accès / de rafraîchissement** : le premier, court (15 min), sert aux appels ; le second, long (7 jours), sert à en obtenir un nouveau.
- **Endpoint** : une route HTTP de l'API (méthode + chemin).
- **Migration (Alembic)** : script qui fait évoluer le schéma de la base de manière versionnée.
- **ORM (SQLAlchemy)** : correspondance entre classes Python et tables SQL.
- **Adaptateur** : couche frontend qui traduit le contrat attendu par l'interface vers les vraies routes de l'API.
- **Signal (Angular)** : valeur réactive ; la vue se met à jour quand elle change.
- **Lazy loading** : un écran n'est chargé que lorsqu'il est demandé.
