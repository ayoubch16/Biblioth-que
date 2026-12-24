# Fonctionnalités IA (Google Gemini)

Deux fonctionnalités utilisent l'IA générative de Google Gemini (offre gratuite) :

| Fonctionnalité | Où | Ce qu'elle fait |
| --- | --- | --- |
| **Assistant** (chatbot) | Espace adhérent, bouton rond en bas à droite | Répond aux questions sur le catalogue (livres, disponibilité), les emprunts, réservations et amendes de l'adhérent, et le fonctionnement de la bibliothèque |
| **Description automatique** | Admin → Livres → Ajouter / Modifier, bouton « Générer la description » | Propose une présentation du livre et une catégorie à partir du titre et des auteurs ; l'administrateur relit avant d'enregistrer |

Le backend FastAPI n'est **pas modifié** : tout se passe dans le frontend.

---

## Lancer avec l'IA

1. Créer une clé gratuite sur **https://aistudio.google.com** (compte Google → « Get API key »).
2. Lancer le frontend avec la clé dans la variable d'environnement `GEMINI_API_KEY` :

   ```powershell
   # PowerShell (Windows)
   cd frontend
   $env:GEMINI_API_KEY="votre-cle"
   npm start
   ```

   ```bash
   # Bash
   cd frontend
   GEMINI_API_KEY=votre-cle npm start
   ```

Sans clé, l'application fonctionne normalement ; seules les deux fonctionnalités IA
affichent « Clé Gemini absente ou invalide ».

> ⚠️ **Ne jamais écrire la clé dans un fichier du projet** (ni `.env`, ni
> `environment.ts`) : le dépôt est public et quiconque pourrait utiliser la clé.

---

## Fonctionnement

```
Navigateur ──/ia/...──▶ proxy de ng serve ──(+ clé)──▶ API Gemini
    │                    (proxy.conf.js)
    └──/api/... (adaptateur)──▶ backend FastAPI   ◀── outils de l'assistant
```

- **La clé reste côté serveur** : `proxy.conf.js` lit `GEMINI_API_KEY` et l'ajoute
  à chaque requête `/ia` (en-tête `x-goog-api-key`). Elle n'arrive jamais dans le
  navigateur.
- **Modèle** : `iaModele` dans `src/environments/environment.ts`
  (`gemini-flash-lite-latest`, ~1 s par appel). `gemini-flash-latest` répond un
  peu mieux mais prend ~20 s par appel en offre gratuite.
- En production (Hostinger), c'est `public/proxy.php` qui joue ce rôle : la
  clé est dans `bibliotheque-config.php`, hors du site. Un adhérent connecté a
  `ia_requetes_par_minute` requêtes par minute et par adresse IP ; un visiteur
  non connecté, plus basse : `ia_requetes_par_minute_visiteur` (5 par défaut).
  Voir [DEPLOIEMENT.md](DEPLOIEMENT.md).

### Assistant

- `core/ia/assistant.service.ts` : conversation (en mémoire, vidée quand
  l'utilisateur change) et instructions système en français.
- `core/ia/assistant-outils.ts` : outils de l'**adhérent**, **tous en lecture
  seule** : `chercher_livres`, `details_livre`, `lister_categories` (partagés,
  voir `outils-catalogue.ts`), puis `mes_emprunts`, `mes_reservations`,
  `mes_amendes`. Ils passent par l'API habituelle avec le jeton de l'adhérent :
  l'assistant ne voit que ce que l'adhérent peut voir et ne peut rien modifier.
- `core/ia/assistant-outils-visiteur.ts` : outils du **visiteur non connecté**,
  catalogue public seulement (`chercher_livres`, `details_livre`,
  `lister_categories`). Aucun outil ne lit un compte. Les catégories sont
  déduites des livres du catalogue public, car `/categories` demande un compte.
  La disponibilité vient du backend (`nb_exemplaires_disponibles` sur le
  catalogue public). Le rôle est choisi à chaque question, selon la connexion.
- Le panneau du visiteur est affiché par `layout/public-layout` uniquement
  sans connexion ; il renvoie vers `/connexion` et `/inscription`.
- `core/ia/ia.service.ts` : appel de l'API Gemini et boucle d'appel d'outils
  (6 tours au plus), délai de 60 s, un nouvel essai si Gemini est surchargé
  (503/429), messages d'erreur en français.
- `features/adherent/assistant/` : panneau de discussion. Les réponses sont
  affichées en texte simple (jamais interprétées comme du HTML).

### Description automatique

- `core/ia/description-livre.service.ts` : une requête avec réponse JSON
  imposée (`description`, `categorie`, `livre_connu`). La catégorie est
  acceptée seulement si elle fait partie des catégories existantes.
- Dans le formulaire du livre : la description est remplie (bouton « Rétablir le
  texte précédent » pour annuler), la catégorie n'est choisie que si aucune ne
  l'était déjà. Si le livre est peu connu de l'IA, un avertissement demande de
  vérifier le texte.

### Limites

- L'offre gratuite de Gemini a des limites de requêtes par minute et par jour
  (voir AI Studio) ; au-delà : « Limite gratuite de Gemini atteinte ».
- En offre gratuite, Google peut utiliser les requêtes pour améliorer ses
  modèles : ne pas y mettre de données personnelles sensibles.
- Une IA peut se tromper, surtout sur des livres peu connus : la description
  doit toujours être relue.

### Tests

`core/ia/ia.service.spec.ts` simule les réponses de Gemini (aucun appel réseau) :
boucle d'outils, erreurs d'outil, JSON, messages d'erreur, validation de la
description.
