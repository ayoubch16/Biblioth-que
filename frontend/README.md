# Ex Libris — Frontend Angular du système de gestion de bibliothèque

Interface web d'une bibliothèque universitaire : catalogue public, espace adhérent
(emprunts, réservations, panier, commandes, amendes) et espace administrateur
(catalogue, exemplaires, circulation, boutique, comptes, inventaire).

Le backend (FastAPI + MySQL) est développé séparément, dans `../backend`. Le
frontend est **branché dessus par défaut** ; il peut aussi fonctionner seul avec
un **faux backend intégré** (« mock ») en changeant une seule valeur
(voir [Mode mock et vrai backend](#mode-mock-et-vrai-backend)).

---

## Sommaire

1. [Installation et lancement](#installation-et-lancement)
2. [Comptes de démonstration](#comptes-de-démonstration)
3. [Mode mock et vrai backend](#mode-mock-et-vrai-backend)
4. [Fonctionnalités](#fonctionnalités)
5. [Architecture du code](#architecture-du-code)
6. [Qualité](#qualité)
7. [Scripts npm](#scripts-npm)

Contrat d'API détaillé pour le backend : **[docs/API.md](docs/API.md)**.

---

## Installation et lancement

### Prérequis

| Outil | Version |
| --- | --- |
| Node.js | **22.12 ou plus récent** (Angular 22 ne fonctionne pas avec Node 18/20) |
| npm | 10 ou plus (fourni avec Node) |

Vérifier : `node -v` doit afficher `v22.x` (ou plus).

### Étapes

```bash
cd frontend
npm install        # installe les dépendances (une seule fois)
npm start          # lance le serveur de développement
```

Ouvrir **http://localhost:4200**. L'application se recharge à chaque modification
du code.

Build de production (fichiers statiques dans `dist/bibliotheque/browser/`) :

```bash
npm run build
```

---

## Comptes de démonstration

En mode mock, la page de connexion propose deux boutons qui remplissent le
formulaire automatiquement. **Mot de passe de tous les comptes : `password123`.**

| Rôle | E-mail | Nom | Remarque |
| --- | --- | --- | --- |
| Administrateur | `admin@exlibris.ma` | Youssef Benali | Accès à `/admin` |
| Administrateur | `claire.martin@exlibris.ma` | Claire Martin | |
| Adhérent | `adherent@exlibris.ma` | Salma El Amrani | Emprunts (dont 1 en retard), réservation, commande |
| Adhérent | `thomas.dubois@mail.com` | Thomas Dubois | Emprunts en retard, amendes |
| Adhérent | `karim.ouazzani@mail.ma` | Karim Ouazzani | Réservation prête à retirer |
| Adhérent | `lucas.moreau@mail.com` | Lucas Moreau | **Compte désactivé** : la connexion est refusée |

Autres adhérents : `nadia.bennani@mail.ma`, `ines.lefevre@mail.com`,
`omar.tazi@mail.ma`, `yasmine.haddad@mail.ma`.

Le jeu de données contient 30 livres, 60 exemplaires, 25 emprunts (dont 5 en
retard), 7 réservations, 5 commandes et 4 amendes. Les dates sont **recalées sur
la date du jour** à chaque chargement : un emprunt « en retard de 7 jours » l'est
toujours, quel que soit le jour de la démonstration.

**Réinitialiser la démo** : les modifications sont conservées dans le navigateur
(localStorage). Pour revenir aux données d'origine, bouton **« Réinitialiser la
démo »** sur le tableau de bord admin.

---

## Mode mock et vrai backend

### Comment fonctionne le mock

Un intercepteur HTTP (`src/app/core/mock/`) capte toutes les requêtes vers
`apiUrl` et y répond depuis `src/assets/mock/db.json`, avec :

- les **mêmes URL, méthodes et formats** que l'API FastAPI (liste paginée
  `{ items, total, page, size }`, erreurs `{ "detail": "…" }`, token Bearer) ;
- toutes les **règles de gestion** (prêts, retours, amendes, réservations, stock,
  transitions de statut) ;
- une **latence simulée** de 200 à 500 ms, pour voir les états de chargement ;
- des écritures **transactionnelles** : une requête en erreur ne modifie rien.

Les composants et services n'en savent rien : ils appellent `HttpClient`
normalement. Le code du mock est chargé à la demande et n'est jamais téléchargé
quand le mock est désactivé.

### Brancher le vrai backend (réglage par défaut)

Dans `src/environments/environment.ts` (développement) et
`src/environments/environment.prod.ts` (build) :

```ts
export const environment = {
  production: false,
  useMock: false, // ← true : faux backend ; false : backend FastAPI
  apiUrl: '/api', // adresse « virtuelle » du contrat (docs/API.md)
  backendUrl: '/backend', // relayé vers http://localhost:8000 par proxy.conf.json
};
```

1. Démarrer le backend (`backend/` : `uv run fastapi dev main.py`, port 8000) ;
2. `npm start`.

Le backend livré n'expose pas exactement le contrat de [docs/API.md](docs/API.md) :
un **adaptateur** (`src/app/core/backend/`) traduit chaque requête vers ses
routes réelles, sans modifier le backend. Fonctionnement, correspondances,
données de démonstration (`scripts/seed-backend.py`) et différences visibles :
**[docs/BACKEND.md](docs/BACKEND.md)**.

> Les boutons « comptes de démonstration » de la page de connexion n'apparaissent
> qu'en mode mock.

---

## Fonctionnalités

### Partie publique
- Accueil : recherche, nouveautés, catégories.
- Catalogue : recherche (avec délai de saisie), filtres (catégorie, auteur,
  disponibilité, vente), tri, pagination, vue cartes ou liste. Les filtres sont
  dans l'URL : une recherche se partage par lien.
- Fiche livre : disponibilité, réservation, ajout au panier, recommandations.
- Connexion et inscription (création d'un compte adhérent).

### Espace adhérent (`/espace`)
- Tableau de bord : prêts en cours, échéances, réservations prêtes, amendes.
- Emprunts (en cours et historique, alertes de retard et amende estimée).
- Réservations (annulation), panier (achat ou réservation), commandes avec suivi.
- Amendes, profil (photo, téléphone, mot de passe).
- **Assistant IA** (Gemini) : questions sur le catalogue, les emprunts, réservations
  et amendes (voir [docs/IA.md](docs/IA.md)).

### Espace administrateur (`/admin`)
- Tableau de bord : indicateurs, emprunts par mois, état du fonds, livres les
  plus empruntés (chaque graphique a une vue tableau accessible).
- Catalogue : livres (plusieurs auteurs, prix et stock de vente), exemplaires
  (code-barres, état, statut), auteurs, éditeurs, catégories.
  **Description automatique** d'un livre et suggestion de catégorie par IA
  (Gemini, voir [docs/IA.md](docs/IA.md)).
- **Prêts et retours** : comptoir de prêt (recherche de l'adhérent, aperçu de
  l'exemplaire), retour par code-barres avec calcul de l'amende, suivi des
  retards et relance par e-mail.
- Réservations (mise de côté, remise), commandes (changement de statut),
  amendes (encaissement).
- Inventaire : répartition par statut et par état, **export CSV** (compatible
  Excel français).
- Utilisateurs : création, modification, activation / désactivation (aucune
  suppression, l'historique est conservé).

Règles appliquées : prêt de **28 jours**, amende de **5 DH par jour** de retard,
un seul panier actif par adhérent, un compte désactivé ne peut ni se connecter ni
emprunter.

---

## Architecture du code

```
src/app/
├── core/                  # singletons, sans interface
│   ├── api/               # API_PATHS (source unique des URL), gestion des erreurs
│   ├── models/            # interfaces TypeScript = contrat de l'API
│   ├── services/          # un service par ressource (HttpClient)
│   ├── interceptors/      # token Bearer, erreurs globales (snackbar, 401)
│   ├── guards/            # accès invité / adhérent / admin
│   ├── mock/              # faux backend (moteur, règles, handlers)
│   ├── backend/           # adaptateur vers le backend FastAPI réel (docs/BACKEND.md)
│   └── ia/                # IA Gemini : assistant, description automatique (docs/IA.md)
├── shared/                # composants, pipes, graphiques, utilitaires réutilisables
├── layout/                # en-têtes, menus, layouts public / adhérent / admin
└── features/              # pages, chargées à la demande
    ├── public/  catalogue/  auth/
    ├── adherent/
    └── admin/
src/styles/                # design system : tokens, thème Material, motifs communs
src/assets/mock/db.json    # données de démonstration (généré par scripts/)
```

Choix techniques (Angular 22) :

| Sujet | Choix |
| --- | --- |
| Composants | Standalone, `ChangeDetectionStrategy.OnPush` partout, application **zoneless** |
| État | Signals (`signal`, `computed`, `input`), `rxResource` pour les chargements |
| Templates | Nouveau control flow (`@if`, `@for`, `@defer` pour les blocs lourds) |
| Injection | `inject()` |
| Formulaires | Reactive Forms typés, messages d'erreur en français |
| HTTP | Intercepteurs fonctionnels : auth → erreurs → mock ou adaptateur backend |
| Routage | Lazy loading de chaque page, guards fonctionnels, paramètres d'URL en `input()` |
| UI | Angular Material 22 (thème M3 personnalisé) + SCSS, mode clair / sombre |
| Performance | Référentiels en cache, recherche avec délai (debounce), pas d'abonnement non libéré (`takeUntilDestroyed`, `toSignal`) |

Direction visuelle « Papier & Encre » : Fraunces pour les titres, Inter pour le
texte, crème et encre, terracotta comme couleur principale. Toutes les couleurs
viennent des variables de `src/styles/_tokens.scss` (y compris le mode sombre).

---

## Qualité

| Contrôle | Résultat |
| --- | --- |
| TypeScript strict, aucun `any` | ✔ (règle ESLint en erreur) |
| ESLint + Prettier | ✔ `npm run lint` sans erreur |
| Tests unitaires (Vitest) | 45 tests : règles du faux backend, authentification, intercepteurs, export CSV |
| Accessibilité | Audit axe-core (WCAG 2.1 AA) sur 24 pages, thèmes clair et sombre : **0 violation**. Navigation au clavier, lien « Aller au contenu », animations réduites si le système le demande |
| Responsive | Vérifié de 390 px à 1366 px, sans défilement horizontal ; les tableaux deviennent des cartes sur mobile |
| Bundle initial | **≈ 387 kB** (≈ 103 kB compressé), budget à 450 kB |

---

## Scripts npm

| Commande | Rôle |
| --- | --- |
| `npm start` | Serveur de développement sur http://localhost:4200 |
| `npm run build` | Build de production dans `dist/` |
| `npm test` | Tests unitaires (Vitest) |
| `npm run lint` | Vérification ESLint |
| `npm run format` | Mise en forme Prettier |
| `npm run build:stats` | Build avec statistiques des bundles |
| `npm run mock:generate` | Régénère `src/assets/mock/db.json` (données déterministes) |
