# Branchement sur le backend FastAPI actuel

Le frontend a été écrit pour le contrat décrit dans [API.md](API.md). Le backend
livré (`../backend`) expose une API différente : autres chemins, pagination
`taille` au lieu de `size`, deux routes de connexion, livres sans les ids de
leurs relations, pas de filtres, pas de statistiques… Plutôt que de réécrire
chaque page, le frontend contient un **adaptateur** qui traduit le contrat vers
le backend réel. **Aucun fichier du backend n'a été modifié.**

## Lancer l'ensemble

1. Démarrer le backend (dans `backend/`, voir son README) :
   `uv run fastapi dev main.py` → http://localhost:8000
2. Démarrer le frontend : `npm start` → http://localhost:4200

`ng serve` relaie `/backend/*` vers `http://localhost:8000/*`
([proxy.conf.json](../proxy.conf.json)) : le navigateur ne parle qu'au port 4200,
il n'y a donc **pas besoin de CORS** en développement.

Pour revenir au faux backend : `useMock: true` dans
`src/environments/environment.ts`.

### Données de démonstration (facultatif)

Sur une base **vide**, après avoir créé le super administrateur :

```bash
# dans backend/
uv run python -m scripts.create_super_admin --email root@exlibris.ma --nom Admin --prenom Super
# dans frontend/ (le backend doit tourner)
python scripts/seed-backend.py src/assets/mock/db.json root@exlibris.ma <mot_de_passe_affiché>
```

Le script crée, via l'API, les mêmes comptes, livres, exemplaires, emprunts,
amendes, réservations et commandes qu'en mode mock. Mot de passe de tous les
comptes (super administrateur compris) : `password123`.

## Fonctionnement

```
page → service → HttpClient ─► authInterceptor ─► errorInterceptor ─► backendAdapterInterceptor
                                                                         │
                       requêtes du contrat (/api/...) ◄──────────────────┘
                                                                         ▼
                                                  core/backend/  ──►  /backend/... (FastAPI)
```

`src/app/core/backend/` (chargé à la demande, absent du bundle initial) :

| Fichier | Rôle |
| --- | --- |
| `backend-client.ts` | Appels HTTP au backend, jetons d'accès et de rafraîchissement (renouvellement automatique sur 401), erreurs |
| `backend-snapshot.ts` | Lit les tables accessibles au compte connecté et les convertit au format de la base du mock |
| `backend-server.ts` | Point d'entrée : connexion, lectures, écritures, cache de 5 s invalidé à chaque écriture |
| `backend-writes.ts` | Chaque écriture du contrat traduite en appels au backend |
| `photos.ts` | Photos de profil gardées dans le navigateur |

- **Lectures** : servies par les handlers du mock sur l'image du backend. Les
  filtres, la recherche, le tri, la pagination, les réponses enrichies
  (`livre`, `utilisateur`…), le tableau de bord et les recommandations sont donc
  identiques en mode mock et en mode backend.
- **Écritures** : la requête est d'abord rejouée par le mock sur une copie. Les
  règles de gestion et les messages d'erreur du frontend s'appliquent avant tout
  appel ; puis l'adaptateur appelle le backend et relit son état réel.

## Correspondances

| Contrat (frontend) | Backend |
| --- | --- |
| `POST /auth/login` | `POST /auth/adherent/login`, puis `/auth/admin/login` si le compte est un administrateur, puis `GET /compte/moi` |
| `POST /auth/register` | `POST /auth/inscription/adherent`, puis connexion |
| `GET /auth/me` | `GET /compte/moi` |
| `GET /livres`, `/livres/{id}` | `GET /catalogue/livres` (toutes les pages) |
| `POST /livres`, `PUT`, `DELETE /livres/{id}` | `POST /catalogue/livres`, `PATCH`, `DELETE /catalogue/livres/{id}` (`auteurs` → `auteur_ids`) |
| auteurs, éditeurs, catégories : `PUT` | `PATCH` sur le même chemin |
| `/exemplaires/{code_barre}` | `/exemplaires/{id_exemplaire}` (id retrouvé par le code-barres) |
| `POST /emprunts` `{ code_barre }` | `POST /emprunts` `{ id_exemplaire, date_retour_prevue }` (+28 jours par défaut) |
| `POST /emprunts/{id}/retour` | `POST /emprunts/{id}/retour` `{ date_retour_effective }` + `POST /amendes` si retard (5 DH/jour) |
| `PATCH /reservations/{u}/{l}` | `PATCH /reservations/{id}` (admin) ; `DELETE /reservations/{id}` (adhérent qui annule) |
| `PATCH /amendes/{id}/payer` | `PATCH /amendes/{id}` `{ payee: true }` |
| `/panier`, `/panier/lignes/{id_livre}` | `/paniers/moi` (créé si absent), `/paniers/{id}/lignes/{id_ligne}` |
| `POST /panier/valider` | `POST /paniers/{id}/valider` |
| `PATCH /commandes/{id}/statut` | `PATCH /commandes/{id}` |
| `GET /utilisateurs` | `GET /admin/utilisateurs` (toutes les pages) |
| `POST /utilisateurs` | `POST /admin/utilisateurs` (adhérent) ou `POST /auth/inscription/admin` (admin) |
| `PUT /utilisateurs/{id}`, `activer`, `desactiver` | `PATCH /admin/utilisateurs/{id}` |
| `PUT /utilisateurs/moi` | `POST /compte/changer-mot-de-passe` puis `PATCH /compte/moi` |
| `GET /stats/dashboard`, recommandations | calculés par le frontend |

Le backend ne gérant pas lui-même les effets secondaires, l'adaptateur les
enchaîne : mettre une réservation « prête » passe un exemplaire à `reserve` ;
la « remettre » crée l'emprunt et la passe à `honoree` ; ajouter un exemplaire
met à jour `quantite_totale` du livre.

## Noms bilingues (français / arabe)

Les livres, catégories, éditeurs, auteurs et utilisateurs ont une version française et une version arabe. Côté backend : `titre_fr` / `titre_ar`, `nom_fr` / `nom_ar`, `prenom_fr` / `prenom_ar`, `description_fr` / `description_ar`. Le contrat du frontend garde les noms `titre`, `nom`, `prenom`, `description` pour la version française, et ajoute `titre_ar`, `nom_ar`, `prenom_ar`, `description_ar` (facultatifs). L'adaptateur fait la correspondance dans les deux sens (`backend-snapshot.ts` pour la lecture, `backend-writes.ts` pour l'écriture). Le texte de l'interface est traduit par `LangueService` : la clé est le texte français, et la langue choisie est mémorisée.

## Différences visibles pour l'utilisateur

- **Visiteur non connecté** : le backend réserve les exemplaires aux comptes
  connectés. Le catalogue affiche le nombre d'exemplaires mais pas leur
  disponibilité (« Connectez-vous pour voir la disponibilité ») et masque le
  filtre « Disponible maintenant ».
- **Création d'un compte par un administrateur** : le backend génère un mot de
  passe temporaire, affiché une fois après la création. À la première connexion,
  l'utilisateur est envoyé sur « Mon profil » pour le remplacer (le backend
  bloque tout le reste d'ici là). Les administrateurs ont désormais aussi une
  page « Mon profil » (menu du compte).
- **Créer un administrateur** : réservé au super administrateur (compte créé par
  le script `create_super_admin`). Un administrateur ne voit que les adhérents
  dans la liste des comptes.
- **Changer de mot de passe** : le mot de passe actuel est demandé.
- **E-mail d'un compte** : non modifiable (le backend ne le permet pas).
- **Photo de profil** : le backend n'accepte qu'un texte de 500 caractères ; la
  photo est gardée dans le navigateur où elle a été choisie.
- **Annulation par l'adhérent** : possible tant que la réservation est « en
  attente » (elle est alors supprimée). Une réservation « prête » s'annule au
  comptoir, car l'adhérent ne peut pas remettre l'exemplaire en rayon.
- Les dates de réservation et de commande sont celles fixées par le serveur.

## À savoir

- La connexion d'un administrateur produit un 403 dans la console du navigateur :
  c'est l'essai sur la route adhérent, attendu.
- L'image du backend est rechargée à chaque écriture et au plus toutes les
  5 secondes : adapté à une bibliothèque de quelques centaines de livres.
- En production (`ng build`), il n'y a pas de proxy : servir le frontend et le
  backend sur le même domaine (reverse proxy `/backend` → FastAPI), ou ajouter
  un middleware CORS au backend et mettre son adresse dans `backendUrl`
  (`environment.prod.ts`).
- Si le backend ajoute un jour les routes du contrat (API.md), l'adaptateur
  pourra être retiré.
