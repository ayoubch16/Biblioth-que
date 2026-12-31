# Tests unitaires du frontend

Ce document explique comment lancer les tests du front, ce que vérifie chaque fichier et comment
en ajouter. La suite compte **31 fichiers** et **245 tests** (Vitest, via `ng test`).
Elle complète les tests du backend (`backend/docs/TESTS.md`) : le front est testé **seul**,
sans serveur ni base de données.

---

## 1. Lancer les tests

```powershell
cd frontend
npm test -- --watch=false          # toute la suite, une fois
npm test                           # mode surveillance : relance à chaque modification
npx ng test --watch=false --include="src/app/shared/utils/**/*.spec.ts"   # un dossier
```

`npm test` régénère d'abord `src/environments/*.ts` à partir des `.env` (script `pretest`).
Les tests tournent dans Node avec **jsdom** (un faux navigateur) : aucun Chrome ni backend requis.

Résultat attendu :

```
Test Files  31 passed (31)
     Tests  245 passed (245)
```

En cas d'échec, Vitest affiche le nom du test (`describe > it`), la valeur attendue (`Expected`),
la valeur reçue (`Received`) et la ligne concernée.

---

## 2. Organisation

Chaque fichier de test (`*.spec.ts`) est placé **à côté du code qu'il teste**.

### 2.1 `src/app/testing/fabriques.ts` : les données de test

Équivalent de `backend/tests/fabriques.py`. Des fonctions qui renvoient des objets valides par
défaut (`emprunt()`, `amende()`, `reservation()`, `panier()`, `lignePanier()`, `page()`…) ;
un test ne précise que ce qui compte pour lui :

```ts
const e = emprunt({ en_retard: true, jours_retard: 4 });
```

### 2.2 Les fichiers de test

| Fichier | Ce qui est vérifié |
|---|---|
| **Utilitaires** (`shared/utils/`) | |
| `dates.spec.ts` | Dates ISO sans décalage UTC, écart en jours (années bissextiles, heure d'été), accord « 1 jour / 3 jours » |
| `emprunts.spec.ts` | Statut d'un emprunt (rendu, en retard, échéance proche), amende estimée à 5 DH/jour, message de retour, lien de relance mailto |
| `statuts.spec.ts` | Libellés, tons et icônes de tous les statuts, transitions autorisées (miroir du backend) |
| `form-errors.spec.ts` | Messages d'erreur des formulaires, validateur « mots de passe identiques » |
| `recherche.spec.ts` | Recherche sans accents ni casse |
| `categorie.spec.ts` | Couleur et icône d'une catégorie |
| `error-state.spec.ts` | Erreurs affichées seulement après l'envoi du formulaire |
| `paginator-intl.spec.ts` | Paginator en français, « 1 – 12 sur 30 », bascule en arabe |
| `image.spec.ts` | Refus d'un fichier qui n'est pas une image ou de plus de 5 Mo |
| `csv.spec.ts` | Export CSV (existant) |
| **Pipes** (`shared/pipes/`) | |
| `prix.pipe.spec.ts` | « 37,5 DH », milliers, « درهم » en arabe, valeur absente « — » |
| `date-langue.pipe.spec.ts` | Formats de date en français et en arabe, date seule lue à midi |
| `auteurs.pipe.spec.ts` | « A, B et C », noms arabes, « Auteur inconnu » |
| `noms-et-titres.pipe.spec.ts` | Nom complet, titre du livre, `traduire`, `pluriel` selon la langue |
| **API et services** (`core/`) | |
| `api/api-helpers.spec.ts` | Construction des URLs, filtres HTTP, messages d'erreur FastAPI (detail, 422, codes HTTP) |
| `services/crud.service.spec.ts` | CRUD des livres ; cache partagé des référentiels, rechargé après chaque modification |
| `services/panier.service.spec.ts` | Compteur d'articles et total, ajout / modification / retrait / validation |
| `services/services-metier.spec.ts` | Emprunts, réservations, amendes : méthode, URL, paramètres, corps |
| `services/theme-et-notifications.spec.ts` | Mode sombre mémorisé ; snackbars (durées, couleurs, traduction) |
| `shared/services/confirm.service.spec.ts` | Boîte de confirmation : true seulement si l'utilisateur confirme |
| **Composants** (`shared/components/`) | |
| `composants-partages.spec.ts` | Badge de statut, état vide, avatar, boîte de confirmation, bouton de thème, tuile KPI |
| **Tests existants** | |
| `core/auth.spec.ts` | Connexion, intercepteurs (token, 401, 403), guards de routes |
| `core/mock/*.spec.ts` | Faux backend : règles métier (emprunts, panier, commandes…) |
| `core/backend/backend-snapshot.spec.ts` | Adaptateur vers le vrai backend FastAPI |
| `core/ia/*.spec.ts` | Assistant IA (outils, erreurs, validation) |
| `core/i18n/*.spec.ts`, `site-footer.spec.ts`, `app.spec.ts` | Langue, RTL, pied de page, démarrage |

---

## 3. Comment lit-on un test ? (Arrange / Act / Assert)

```ts
it('5 DH par jour de retard pour un emprunt en retard', () => {
  const e = emprunt({ en_retard: true, jours_retard: 4 }); // Arrange : préparer les données
  const montant = amendeEstimee(e);                        // Act : appeler le code testé
  expect(montant).toBe(20);                                // Assert : vérifier le résultat
});
```

Trois techniques reviennent souvent :

- **Requêtes HTTP simulées** : `HttpTestingController` intercepte les appels ; le test vérifie
  la méthode, l'URL et le corps, puis répond avec `flush(...)`. Aucune requête ne part.
- **Date figée** : `vi.useFakeTimers()` + `vi.setSystemTime(...)` pour que « aujourd'hui » soit
  toujours le même jour (calculs d'échéance reproductibles).
- **Langue** : `TestBed.inject(LangueService).choisir('ar')` passe en arabe ; chaque fichier
  remet le français dans `afterEach`, car la langue est partagée par toute l'application.

---

## 4. Ajouter un test

1. Créer `mon-fichier.spec.ts` à côté de `mon-fichier.ts`.
2. Réutiliser les fabriques de `src/app/testing/fabriques.ts` (ou en ajouter une).
3. Si le test change la langue, la date ou le `localStorage`, les remettre dans `afterEach`.
4. Lancer `npm test -- --watch=false`, puis `npm run lint`.

---

## 5. Limites connues

- Les pages complètes (catalogue, tableau de bord…) ne sont pas testées une par une : leur logique
  est surtout dans les services, pipes et utilitaires, qui le sont.
- Le redimensionnement réel d'une image (canvas) n'est pas testé : jsdom ne dessine pas.
- Ce sont des tests **unitaires** : ils ne vérifient pas le dialogue avec le vrai backend
  (c'est le rôle des tests du backend et des essais manuels).
