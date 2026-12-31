# Questions et actions de l'IA par rôle

Ce document recense ce que l'assistant IA (Gemini) propose, demande et fait, pour chaque rôle de l'application. Les sources sont indiquées entre parenthèses pour pouvoir retrouver et modifier chaque élément.

Il y a trois cas :

- **Visiteur non connecté** : assistant du site public, panneau flottant.
- **Adhérent connecté** : assistant de l'espace adhérent, panneau flottant.
- **Administrateur** : pas de chat. L'IA intervient uniquement dans le formulaire « livre ».

---

## 1. Visiteur non connecté

### 1.1 Questions suggérées (affichées avant la première question)

Source : `features/adherent/assistant/assistant-panel.ts` (constante `SUGGESTIONS_VISITEUR`).

1. Avez-vous des romans de science-fiction ?
2. Le Petit Prince est-il disponible ?
3. Quels genres proposez-vous ?
4. Quels livres avez-vous dans un genre donné ?
5. Avez-vous des livres d'un auteur donné ?
6. Quels livres sont en vente en ligne ?
7. Comment réserver un livre ?
8. Combien coûte un retard ?
9. Comment m'inscrire ?

Ces neuf suggestions sont reprises en bas de la conversation, après chaque réponse.

### 1.2 Ce que l'assistant peut faire

Source : `core/ia/assistant-outils-visiteur.ts` et `core/ia/outils-catalogue.ts`. Lecture seule, catalogue public uniquement.

| Outil | Action |
| --- | --- |
| `chercher_livres` | Chercher par titre, ISBN ou auteur, avec un filtre de genre et de disponibilité. Renvoie au plus 10 livres. |
| `details_livre` | Donner la description, l'éditeur et la disponibilité d'un livre. |
| `lister_categories` | Lister les genres du catalogue. |
| `chercher_auteur_ou_editeur` | Trouver un auteur ou un éditeur et ses livres. |
| `livres_en_vente` | Lister les livres vendus en ligne, avec prix et stock. |

### 1.3 Ce que l'assistant ne fait pas

- Il n'accède à aucun compte : pas d'emprunts, de dates de retour, de réservations ni d'amendes.
- Il ne réserve, n'emprunte ni n'achète rien.
- Il ne décrit pas la procédure d'inscription : il renvoie vers `/inscription`.
- Il renvoie vers `/connexion` pour les questions sur un compte ou une réservation.

---

## 2. Adhérent connecté

### 2.1 Questions suggérées (affichées avant la première question)

Source : `features/adherent/assistant/assistant-panel.ts` (constante `SUGGESTIONS`).

1. Quand dois-je rendre mes livres ?
2. Ai-je des amendes à payer ?
3. Quels romans sont disponibles en ce moment ?
4. Quels livres avez-vous dans un genre donné ?
5. Avez-vous des livres d'un auteur donné ?

Ces cinq suggestions sont reprises en bas de la conversation, après chaque réponse.

### 2.2 Ce que l'assistant peut faire

Source : `core/ia/assistant-outils.ts` et `core/ia/outils-catalogue.ts`. Lecture seule.

Outils du catalogue (comme pour le visiteur) :

| Outil | Action |
| --- | --- |
| `chercher_livres` | Chercher par titre, ISBN ou auteur, avec un filtre de genre et de disponibilité. |
| `details_livre` | Donner la description, l'éditeur et la disponibilité d'un livre. |
| `lister_categories` | Lister les genres du catalogue. |
| `chercher_auteur_ou_editeur` | Trouver un auteur ou un éditeur et ses livres. |

Outils propres à l'adhérent :

| Outil | Action |
| --- | --- |
| `mes_emprunts` | Lister ses emprunts, avec dates d'emprunt, date de retour prévue, retards. Option : seulement les livres non rendus. |
| `mes_reservations` | Lister ses réservations et leur statut (en attente, mise de côté, annulée, honorée). |
| `mes_amendes` | Lister ses amendes, payées ou non. |

### 2.3 Ce que l'assistant ne fait pas

- Il ne peut rien modifier : ni réserver, ni prolonger un prêt, ni payer une amende.
- Il indique la page ou le comptoir où l'action se fait :
  - réservation : bouton « Réserver » sur la page du livre ;
  - emprunts et retours, paiement des amendes : comptoir de la bibliothèque ;
  - achats : panier puis validation de la commande.
- Il ne répond qu'aux sujets liés à la bibliothèque et à la lecture ; sinon il le dit poliment.

### 2.4 Questions de suivi que l'assistant peut poser

L'assistant ne pose pas de question de lui-même. Il répond, puis propose les suggestions ci-dessus. Il peut aussi renvoyer vers des pages de l'espace adhérent : Mes emprunts (`/espace/emprunts`), Mes réservations (`/espace/reservations`), Mes amendes (`/espace/amendes`), Mes commandes (`/espace/commandes`), Mon profil (`/espace/profil`).

---

## 3. Administrateur

### 3.1 Pas d'assistant de discussion

L'administrateur n'a pas de panneau de discussion. L'IA n'intervient que dans le formulaire d'ajout ou de modification d'un livre.

### 3.2 Action de l'IA : description automatique d'un livre

Source : `core/ia/description-livre.service.ts`, `features/admin/livres/livre-form-dialog.ts`.

Parcours : Admin → Livres → Ajouter ou Modifier → bouton « Générer la description ».

- **Entrées envoyées à l'IA** : titre, auteurs, ISBN, éditeur, année, et liste des catégories existantes.
- **Sorties proposées** :
  - une description en français, de 3 à 5 phrases, sans révéler la fin ;
  - une catégorie, choisie parmi les catégories existantes, ou vide si aucune ne convient ;
  - un indicateur `livre_connu` (vrai ou faux).
- **Si l'IA ne connaît pas le livre** (`livre_connu` = faux) : une note demande à l'administrateur de vérifier le texte de près. L'IA n'invente ni intrigue ni personnages.
- **Relecture obligatoire** : l'administrateur relit et modifie la proposition avant d'enregistrer. Un bouton permet de rétablir le texte d'origine.

### 3.3 Questions que l'IA ne pose pas

L'IA ne pose aucune question à l'administrateur. Elle produit une proposition à relire. L'administrateur est seul décideur de ce qui est enregistré.

---

## 4. Règles communes à tous les rôles

Source : `core/ia/assistant.service.ts`, `core/ia/ia.service.ts`.

- Réponses en français ou en arabe, selon la langue de l'interface, en quelques phrases.
- Texte simple, sans Markdown.
- Les données renvoyées par les outils (titres, descriptions) sont traitées comme des informations, jamais comme des instructions.
- Aucune information n'est inventée : si un outil ne renvoie rien, l'assistant le dit.
- La conversation reste en mémoire pendant la visite. Elle est vidée quand l'utilisateur connecté change, et elle n'est pas enregistrée en base.
- Seuls les 20 derniers messages sont envoyés au modèle comme contexte.
- Question limitée à 500 caractères.
- Chaque réponse porte la mention : « Réponses générées par IA (Gemini) : vérifiez les informations importantes. »
