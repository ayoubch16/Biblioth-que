# Contrat d'API attendu par le frontend

Ce document décrit **exactement** ce que le frontend Angular envoie et attend.

**Champs arabes (facultatifs).** Les livres (`titre_ar`, `description_ar`), les catégories (`nom_ar`), les éditeurs (`nom_ar`), les auteurs (`nom_ar`, `prenom_ar`) et les utilisateurs (`nom_ar`, `prenom_ar`) peuvent avoir une version arabe. `titre`, `nom`, `prenom` et `description` restent la version française. Ces champs sont `null` quand aucune traduction n'est saisie.
Le faux backend du frontend (`src/app/core/mock/`) applique déjà ce contrat :
en cas de doute, son comportement fait référence, et les interfaces TypeScript de
`src/app/core/models/` décrivent chaque objet champ par champ.

Si un chemin doit changer côté FastAPI, il suffit de le modifier dans
`src/app/core/api/api-endpoints.ts` (un seul fichier côté frontend).

> Le backend livré n'implémente pas ce contrat tel quel : le frontend s'y branche
> par un adaptateur décrit dans [BACKEND.md](BACKEND.md).

---

## 1. Conventions générales

### URL et format
- Préfixe : **`/api`** (le frontend appelle `http://localhost:8000/api/...`).
- Corps et réponses en **JSON**, noms de champs en `snake_case` (identiques au MCD :
  `id_livre`, `date_retour_prevue`…).
- Dates : `"AAAA-MM-JJ"` (ex. `"2026-12-09"`) ; date-heure (commandes) :
  `"2026-12-09T14:30:00"`.
- Montants en dirhams (nombre, ex. `75` ou `75.5`).

### CORS
Autoriser l'origine `http://localhost:4200`, toutes les méthodes
(`GET POST PUT PATCH DELETE`) et l'en-tête `Authorization`.

### Authentification
- `POST /auth/login` renvoie un token ; le frontend l'envoie ensuite sur chaque
  requête : `Authorization: Bearer <token>`.
- **401** = pas de token, token invalide ou expiré → le frontend déconnecte
  l'utilisateur et le renvoie à la page de connexion. Un compte désactivé doit
  aussi recevoir 401 sur ses requêtes suivantes (son token n'est plus valable).
- **403** = connecté mais pas le bon rôle (ex. un adhérent sur une route admin).

### Erreurs
Format FastAPI standard, **le texte de `detail` est affiché tel quel à
l'utilisateur** (en français, donc) :

```json
{ "detail": "Cet exemplaire est déjà emprunté" }
```

Les erreurs de validation Pydantic (422, `detail` = liste) sont aussi gérées.

| Code | Usage |
| --- | --- |
| 400 | Donnée invalide (ex. date de retour avant la date d'emprunt) |
| 401 | Authentification absente / invalide, identifiants incorrects |
| 403 | Rôle insuffisant, compte désactivé à la connexion, ressource d'un autre utilisateur |
| 404 | Ressource introuvable |
| 409 | **Conflit avec une règle de gestion** (doublon, exemplaire déjà emprunté, stock insuffisant, transition de statut interdite…) |
| 422 | Validation Pydantic |

### Pagination
**Toutes les listes** (sauf les recommandations) sont paginées :

- paramètres : `?page=1&size=20` (`page` commence à **1**, `size` = 20 par défaut) ;
- réponse :

```json
{ "items": [ ... ], "total": 57, "page": 1, "size": 20 }
```

Tailles maximales à accepter : `size=1000` (le frontend charge les auteurs,
éditeurs et catégories en entier pour les listes déroulantes) et `size=10000`
sur `GET /exemplaires` (inventaire complet).

### Filtres
Paramètres facultatifs ; booléens envoyés en `true` / `false`. `q` = recherche
texte **insensible à la casse et aux accents** si possible.

---

## 2. Rôles

| Rôle | Valeur | Accès |
| --- | --- | --- |
| Visiteur | — | catalogue, référentiels, connexion, inscription |
| Adhérent | `adherent` | son espace : emprunts, réservations, panier, commandes, amendes, profil |
| Administrateur | `admin` | tout l'espace `/admin` |

Dans les tableaux ci-dessous : **Public**, **Connecté** (tout rôle),
**Adhérent**, **Admin**.

---

## 3. Endpoints

### Authentification

| Méthode | Chemin | Accès | Corps | Réponse |
| --- | --- | --- | --- | --- |
| POST | `/auth/login` | Public | `{ email, mot_de_passe }` | `TokenResponse` |
| POST | `/auth/register` | Public | `{ nom, prenom, email, mot_de_passe, telephone? }` → crée **toujours** un `adherent` | `TokenResponse` (201) |
| GET | `/auth/me` | Connecté | — | `Utilisateur` |

```json
// TokenResponse
{ "access_token": "…", "token_type": "bearer", "utilisateur": { /* Utilisateur */ } }
```

- Mauvais e-mail ou mot de passe → **401** `"E-mail ou mot de passe incorrect"`.
- Compte désactivé → **403** `"Ce compte a été désactivé. Contactez la bibliothèque."`.
- E-mail déjà utilisé à l'inscription → **409**.

`Utilisateur` (jamais de mot de passe dans une réponse) :
`id_utilisateur, nom, prenom, email, role, photo_profil (data-URL ou null), telephone, date_inscription, actif`.

### Livres

| Méthode | Chemin | Accès | Paramètres / corps | Réponse |
| --- | --- | --- | --- | --- |
| GET | `/livres` | Public | `q, categorie, auteur, editeur, disponible, en_vente, tri, page, size` | `Page<Livre>` |
| GET | `/livres/{id}` | Public | — | `Livre` |
| POST | `/livres` | Admin | `LivreCreate` | `Livre` (201) |
| PUT | `/livres/{id}` | Admin | `LivreCreate` | `Livre` |
| DELETE | `/livres/{id}` | Admin | — | 204 |
| GET | `/livres/{id}/recommandations` | Public | — | `Livre[]` (6 max, **non paginé**) |
| GET | `/recommandations/moi` | Connecté | — | `Livre[]` (6 max, non paginé) |

- `q` cherche dans le titre, l'ISBN et le nom des auteurs.
- `disponible=true` : au moins un exemplaire au statut `disponible`.
- `en_vente=true` : `prix_vente` non nul et `stock_vente > 0`.
- `tri` : `titre`, `annee_publication`, `prix_vente`, `id_livre`,
  `nb_exemplaires_disponibles` ; préfixe `-` = décroissant (`-annee_publication`).

`LivreCreate` : `isbn, titre, titre_ar, description, description_ar, annee_publication, prix_vente (null =
pas en vente), stock_vente, id_editeur, id_categorie, auteurs: number[]` (ids,
au moins un).

`Livre` (réponse **enrichie**, relations résolues) : les champs ci-dessus, avec
en plus :
- `auteurs: Auteur[]` (objets, pas des ids) ;
- `editeur: Editeur | null` et `categorie: Categorie | null` ;
- `quantite_totale` (nombre d'exemplaires) et `nb_exemplaires_disponibles` (champs calculés).

Suppression refusée (**409**) si le livre a un historique d'emprunts, figure dans
une commande ou a une réservation en cours.

### Référentiels : auteurs, éditeurs, catégories

Même schéma pour les trois ressources (`/auteurs`, `/editeurs`, `/categories`) :

| Méthode | Chemin | Accès | Paramètres / corps | Réponse |
| --- | --- | --- | --- | --- |
| GET | `/auteurs` | Public | `q, tri, page, size` | `Page<Auteur>` |
| GET | `/auteurs/{id}` | Public | — | `Auteur` |
| POST | `/auteurs` | Admin | `{ nom, prenom, nationalite }` | `Auteur` (201) |
| PUT | `/auteurs/{id}` | Admin | idem | `Auteur` |
| DELETE | `/auteurs/{id}` | Admin | — | 204 |

- `Auteur` : `id_auteur, nom, prenom, nationalite` (tri : `nom`, `prenom`, `nationalite`).
- `Editeur` : `id_editeur, nom, pays` (tri : `nom`, `pays`).
- `Categorie` : `id_categorie, nom` (nom **unique** → 409 si doublon, sans tenir compte de la casse).
- Suppression refusée (**409**) si l'élément est utilisé par au moins un livre.

### Exemplaires (admin)

Identifiés par leur **code-barres** (texte, ex. `BIB-004-02`).

| Méthode | Chemin | Accès | Paramètres / corps | Réponse |
| --- | --- | --- | --- | --- |
| GET | `/exemplaires` | Admin | `livre, statut, etat, q, page, size` (jusqu'à 10000) | `Page<Exemplaire>` |
| GET | `/exemplaires/{code_barre}` | Admin | — | `Exemplaire` |
| POST | `/exemplaires` | Admin | `{ code_barre, etat, id_livre, statut? }` | `Exemplaire` (201) |
| PATCH | `/exemplaires/{code_barre}` | Admin | `{ etat?, statut? }` | `Exemplaire` |

- `etat` : `neuf | bon | use | abime` ; `statut` : `disponible | emprunte | reserve | perdu`.
- `Exemplaire` : `code_barre, etat, statut, id_livre, livre: LivreResume`.
- Code-barres déjà existant → 409. Un exemplaire n'est **jamais supprimé**
  (statut `perdu`). Le statut `emprunte` ne se pose pas à la main (400) : il
  vient de l'enregistrement d'un prêt. Pas de changement de statut tant qu'un
  prêt est en cours (409).

### Emprunts

| Méthode | Chemin | Accès | Paramètres / corps | Réponse |
| --- | --- | --- | --- | --- |
| GET | `/emprunts` | Admin | `en_cours, en_retard, utilisateur, code_barre, q, page, size` | `Page<Emprunt>` |
| GET | `/emprunts/moi` | Connecté | `en_cours, page, size` | `Page<Emprunt>` |
| POST | `/emprunts` | Admin | `{ id_utilisateur, code_barre, date_emprunt?, date_retour_prevue? }` | `Emprunt` (201) |
| POST | `/emprunts/{id}/retour` | Admin | `{}` | `{ emprunt: Emprunt, amende: Amende \| null }` |

- `en_cours=true` : `date_retour_effective` nulle ; `code_barre` = égalité exacte
  (sert au retour au comptoir) ; `q` cherche dans le titre, le code-barres, le nom
  et l'e-mail de l'adhérent. Tri : date d'emprunt décroissante.
- `Emprunt` : `id_emprunt, date_emprunt, date_retour_prevue, date_retour_effective,
  id_utilisateur, code_barre, livre: LivreResume, utilisateur: UtilisateurResume`
  + **champs calculés à la date du jour** : `en_retard` (bool), `jours_retard` (int).

Règles du prêt (`POST /emprunts`) :
- l'utilisateur doit être un adhérent (400) **actif** (409) ;
- l'exemplaire ne doit pas être déjà emprunté ni perdu (409) ;
- un exemplaire `reserve` ne peut être prêté qu'à l'adhérent dont la réservation
  est `prete` ; cette réservation passe alors à `honoree` ;
- par défaut `date_emprunt` = aujourd'hui et `date_retour_prevue` = +28 jours ;
  `date_retour_prevue` antérieure à `date_emprunt` → 400 ;
- l'exemplaire passe à `emprunte`.

Règles du retour :
- déjà rendu → 409 ;
- `date_retour_effective` = aujourd'hui, l'exemplaire repasse `disponible` ;
- en cas de retard, **une amende est créée** : `jours de retard × 5 DH`, liée à
  cet emprunt.

### Réservations

Clé : couple **(id_utilisateur, id_livre)**.

| Méthode | Chemin | Accès | Paramètres / corps | Réponse |
| --- | --- | --- | --- | --- |
| GET | `/reservations` | Admin | `statut, utilisateur, livre, q, page, size` | `Page<Reservation>` |
| GET | `/reservations/moi` | Connecté | `page, size` | `Page<Reservation>` |
| POST | `/reservations` | Adhérent | `{ id_livre }` (utilisateur = celui du token) | `Reservation` (201) |
| PATCH | `/reservations/{id_utilisateur}/{id_livre}` | Connecté | `{ statut }` | `Reservation` |

- `Reservation` : `id_utilisateur, id_livre, date_reservation, statut, livre:
  LivreResume, utilisateur: UtilisateurResume`.
- `statut` : `en_attente → prete → honoree`, et `annulee` depuis `en_attente` ou
  `prete`. Toute autre transition → 409.
  - `prete` : un exemplaire disponible du livre passe à `reserve` (409 s'il n'y en a aucun) ;
  - `honoree` : un prêt est créé sur l'exemplaire mis de côté ;
  - `annulee` depuis `prete` : l'exemplaire mis de côté redevient `disponible`.
- Un adhérent ne peut que **annuler sa propre** réservation (sinon 403).
- Réserver un livre déjà emprunté par soi ou déjà réservé (en cours) → 409. Une
  ancienne réservation `annulee` / `honoree` du même couple est réutilisée.

### Amendes

| Méthode | Chemin | Accès | Paramètres | Réponse |
| --- | --- | --- | --- | --- |
| GET | `/amendes` | Admin | `payee, utilisateur, q, page, size` | `Page<Amende>` |
| GET | `/amendes/moi` | Connecté | `page, size` | `Page<Amende>` |
| PATCH | `/amendes/{id}/payer` | Admin | `{}` | `Amende` (409 si déjà payée) |

`Amende` : `id_amende, montant, payee, id_emprunt, emprunt: { code_barre,
date_emprunt, date_retour_prevue, date_retour_effective, livre: LivreResume },
utilisateur: UtilisateurResume`. Tri : impayées d'abord.

### Panier (adhérents)

Un seul panier `actif` par adhérent, créé automatiquement au premier accès.

| Méthode | Chemin | Accès | Corps | Réponse |
| --- | --- | --- | --- | --- |
| GET | `/panier` | Adhérent | — | `Panier` |
| POST | `/panier/lignes` | Adhérent | `{ id_livre, type_action, quantite }` | `Panier` (201) |
| PATCH | `/panier/lignes/{id_livre}` | Adhérent | `{ quantite?, type_action? }` | `Panier` |
| DELETE | `/panier/lignes/{id_livre}` | Adhérent | — | `Panier` |
| POST | `/panier/valider` | Adhérent | `{}` | `ValidationPanier` |

- `type_action` : `achat | reservation` ; quantité toujours 1 pour une réservation.
- Un livre n'apparaît qu'une fois par panier (409). Achat d'un livre non vendu
  (400) ou au-delà de `stock_vente` (409).
- `Panier` : `id_panier, statut, date_creation, id_utilisateur, lignes, total`
  avec `lignes[]` = `{ id_panier, id_livre, type_action, quantite, sous_total,
  livre: LivreResume + prix_vente + stock_vente }`.
- **Validation**, en une seule transaction (si une ligne échoue, rien n'est enregistré) :
  les achats deviennent **une** commande `en_attente` (prix copiés dans les lignes,
  stock décrémenté), les réservations deviennent des réservations `en_attente`,
  le panier passe à `valide`. Réponse : `{ panier, commande: Commande | null, reservations: Reservation[] }`.
  Panier vide → 400.

### Commandes

| Méthode | Chemin | Accès | Paramètres / corps | Réponse |
| --- | --- | --- | --- | --- |
| GET | `/commandes` | Admin | `statut, utilisateur, q, page, size` | `Page<Commande>` |
| GET | `/commandes/moi` | Connecté | `page, size` | `Page<Commande>` |
| GET | `/commandes/{id}` | Connecté | — | `Commande` (403 si ce n'est pas la sienne et pas admin) |
| PATCH | `/commandes/{id}/statut` | Admin | `{ statut }` | `Commande` |

- `q` : numéro de commande, nom ou e-mail du client. Tri : date décroissante.
- `Commande` : `id_commande, date_commande (date-heure), statut, montant_total,
  id_utilisateur, utilisateur: UtilisateurResume, lignes: [{ id_commande, id_livre,
  quantite, prix_unitaire, livre: LivreResume }]`.
- Transitions : `en_attente → payee → expediee → livree` ; `annulee` depuis
  `en_attente` ou `payee` (remet les livres en stock). Sinon 409.

### Utilisateurs

| Méthode | Chemin | Accès | Paramètres / corps | Réponse |
| --- | --- | --- | --- | --- |
| GET | `/utilisateurs` | Admin | `q, role, actif, page, size` | `Page<Utilisateur>` |
| GET | `/utilisateurs/{id}` | Admin | — | `Utilisateur` |
| POST | `/utilisateurs` | Admin | `{ nom, prenom, email, mot_de_passe, role, telephone?, photo_profil? }` | `Utilisateur` (201) |
| PUT | `/utilisateurs/{id}` | Admin | `{ nom, prenom, email, role, telephone, photo_profil }` | `Utilisateur` |
| PATCH | `/utilisateurs/{id}/activer` | Admin | `{}` | `Utilisateur` |
| PATCH | `/utilisateurs/{id}/desactiver` | Admin | `{}` | `Utilisateur` (409 sur son propre compte) |
| PUT | `/utilisateurs/moi` | Connecté | `{ nom, prenom, telephone, photo_profil, mot_de_passe? }` | `Utilisateur` |

- **Pas de DELETE** : un compte est désactivé, jamais supprimé.
- `photo_profil` : image redimensionnée par le frontend (256 px max) et envoyée
  en **data-URL** (`data:image/jpeg;base64,...`), ou `null`. Prévoir une colonne
  `TEXT` / `MEDIUMTEXT`.
- `mot_de_passe` dans `PUT /utilisateurs/moi` : présent seulement pour en changer.

### Statistiques

| Méthode | Chemin | Accès | Réponse |
| --- | --- | --- | --- |
| GET | `/stats/dashboard` | Admin | `DashboardStats` |

```json
{
  "nb_livres": 30,
  "nb_exemplaires": 60,
  "nb_adherents_actifs": 7,
  "exemplaires_par_statut": { "disponible": 43, "emprunte": 14, "reserve": 1, "perdu": 2 },
  "emprunts_en_cours": 13,
  "emprunts_en_retard": 5,
  "amendes_impayees": { "nombre": 2, "montant": 95 },
  "ventes_du_mois": { "nb_commandes": 2, "montant": 900 },
  "top_livres": [{ "livre": { /* LivreResume */ }, "nb_emprunts": 4 }],
  "emprunts_par_mois": [{ "mois": "2026-01", "nb_emprunts": 3 }]
}
```

`top_livres` : 5 éléments. `emprunts_par_mois` : les **12 derniers mois**, du plus
ancien au plus récent, mois sans emprunt inclus (valeur 0).

---

## 4. Objets résumés

Intégrés dans les autres réponses pour éviter des requêtes supplémentaires :

```json
// LivreResume
{ "id_livre": 4, "titre": "L’Étranger", "isbn": "9782070360024", "id_categorie": 1, "auteurs": ["Albert Camus"] }

// UtilisateurResume
{ "id_utilisateur": 3, "nom": "El Amrani", "prenom": "Salma", "email": "adherent@exlibris.ma" }
```

---

## 5. Données de test

`src/assets/mock/db.json` contient un jeu de données complet et cohérent
(10 utilisateurs, 30 livres, 60 exemplaires, emprunts, réservations, commandes,
amendes) qui peut servir de base aux seeds MySQL. Mot de passe de tous les
comptes : `password123` (en clair dans le mock uniquement ; à hacher côté
backend, par exemple avec bcrypt). Il est généré par
`scripts/generate-mock-db.mjs`.
