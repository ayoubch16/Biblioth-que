# Tests unitaires du backend

Ce document explique comment lancer la suite de tests, ce que fait chaque fichier, et comment
en ajouter. La suite couvre **10 entités** du domaine (utilisateur, authentification, emprunt,
amende, réservation, exemplaire, favori, catégorie, éditeur, auteur, livre) et **134 tests**.

---

## 1. Prérequis

- Python 3.13 et `uv` (déjà utilisés par le projet).
- Les dépendances du projet, dont `pytest` (ajouté dans le groupe `dev` de `pyproject.toml`).

```powershell
cd backend
uv sync        # crée .venv et installe les dépendances, y compris pytest
```

**Aucun serveur MySQL n'est nécessaire** et le fichier `.env.dev` n'est pas lu : `tests/conftest.py`
fournit ses propres valeurs et utilise une base **SQLite en mémoire**, recréée à chaque test.

---

## 2. Lancer les tests

Toutes les commandes se lancent depuis le dossier `backend/`.

| Action | Commande |
|---|---|
| Lancer toute la suite | `uv run pytest` |
| Affichage détaillé (un nom par test) | `uv run pytest -v` |
| Un seul fichier | `uv run pytest tests/test_emprunt.py` |
| Un seul test | `uv run pytest tests/test_authentification.py::test_cas_2_mauvais_mot_de_passe_est_refuse` |
| Filtrer par mot-clé dans le nom | `uv run pytest -k emprunt` |
| Arrêter au premier échec | `uv run pytest -x` |
| Voir les print() et le détail des échecs | `uv run pytest -s -v` |

**Résultat attendu** : `134 passed`. Les avertissements éventuels ne sont pas des échecs.

### Lire un échec

Quand un test échoue, pytest affiche :
1. le nom du test et son fichier ;
2. la ligne exacte qui a échoué, avec les valeurs des variables (`assert x == y`) ;
3. pour une exception attendue mais absente, le message `DID NOT RAISE`.

Relancez seulement le test concerné avec `-v` pour isoler le problème.

---

## 3. Comment la suite est organisée

```
backend/
├── pyproject.toml              ← configuration pytest (section [tool.pytest.ini_options])
├── docs/TESTS.md               ← ce document
└── tests/
    ├── __init__.py             ← vide, rend "tests" importable (from tests.fabriques import ...)
    ├── conftest.py             ← environnement de test + base SQLite (fixtures partagées)
    ├── fabriques.py            ← fonctions qui créent des objets de test valides
    ├── test_securite.py        ← mots de passe, jetons JWT, règles de rôles
    ├── test_authentification.py← cas de connexion (diapos) + rotation des jetons
    ├── test_utilisateur.py     ← entité Utilisateur
    ├── test_emprunt.py         ← entité Emprunt et schémas de prêt
    ├── test_amende.py          ← entité Amende
    ├── test_reservation.py     ← entité Réservation
    ├── test_exemplaire_favori.py ← entités Exemplaire et Favori
    └── test_catalogue.py       ← entités Categorie, Editeur, Auteur, Livre
```

### 3.1 `pyproject.toml`

```toml
[tool.pytest.ini_options]
testpaths = ["tests"]   # pytest ne cherche les tests que dans ce dossier
pythonpath = ["."]      # la racine backend/ est importable : "from src..." fonctionne
```

### 3.2 `tests/conftest.py` : la base de la suite

pytest lit ce fichier automatiquement. Il contient :

- **Les variables d'environnement factices**, posées *avant* l'import de l'application. Le module
  `src/core/config.py` valide `MYSQL_*` et `SECRET_KEY` à l'import ; ces valeurs évitent de dépendre
  d'un fichier `.env` local.
- **`_bcrypt_rapide`** (automatique) : réduit le coût de bcrypt à 4 tours pendant les tests.
  Le comportement (sel, vérification) reste identique ; seul le temps baisse (la suite passe de ~39 s à ~4 s).
- **`engine`** : crée une base SQLite en mémoire avec toutes les tables, puis la détruit.
  `PRAGMA foreign_keys=ON` active les clés étrangères, comme MySQL, pour que les suppressions
  en cascade soient testées réellement.
- **`db`** : une session SQLAlchemy sur cette base, configurée comme `src/db/__init__.py`.

### 3.3 `tests/fabriques.py` : les données de test

Une fonction par entité (`creer_utilisateur`, `creer_livre`, `creer_exemplaire`, `creer_emprunt`...).
Chaque test ne fournit que ce qui l'intéresse (par exemple `actif=False`) ; le reste prend une valeur
valide par défaut. Les fabriques écrivent directement en base, sans passer par les services, pour que
le test n'isole que le service qu'il veut vérifier.

### 3.4 Les fichiers de test

| Fichier | Entité / sujet | Ce qu'il vérifie (règles métier) | Nombre |
|---|---|---|---|
| `test_securite.py` | Sécurité, rôles | Hash bcrypt (sel, pas de clair). JWT : type access/refresh non interchangeable, expiration, mauvaise clé. Matrice de visibilité par rôle. | 21 |
| `test_authentification.py` | Authentification | Six cas de connexion (valide, mauvais mot de passe, email inconnu, compte désactivé, mauvais rôle, casse). Deux cas de rafraîchissement (rotation, détection de rejeu) et les autres règles de jetons. | 15 |
| `test_utilisateur.py` | Utilisateur | Inscription (email normalisé, doublon, longueur du mot de passe), comptes temporaires, changement de mot de passe, pagination et visibilité, modification par admin, suppression avec historique. | 21 |
| `test_emprunt.py` | Emprunt | Création (compte actif, exemplaire disponible), retour (libère l'exemplaire, un seul retour), dates cohérentes, modification, suppression refusée si amendes. | 16 |
| `test_amende.py` | Amende | Création liée à un prêt, montant positif, paiement, filtres par statut et par utilisateur. | 8 |
| `test_reservation.py` | Réservation | Une réservation active par livre et par adhérent, annulation puis nouvelle réservation, état « honorée » définitif. | 10 |
| `test_exemplaire_favori.py` | Exemplaire, Favori | Code-barres unique, suppression refusée si prêté, clé composite des favoris, confidentialité (chacun ne voit que les siens), tri. | 16 |
| `test_catalogue.py` | Catégorie, Éditeur, Auteur, Livre | Doublons (casse ignorée), entités utilisées non supprimables, cascade des auteurs, ISBN 10 ou 13 chiffres, références inexistantes, historique protégé. | 27 |

---

## 4. Comment lit-on un test ? (structure Arrange / Act / Assert)

Chaque test suit le même schéma, écrit dans les commentaires :

```python
def test_marquer_l_amende_comme_payee(db):
    # Arrange : préparer les données (un prêt en retard, une amende non payée)
    emprunt = _pret_en_retard(db, creer_utilisateur(db))
    amende = creer_amende(db, AmendeCreate(id_emprunt=emprunt.id_emprunt, montant=Decimal("25")))

    # Act : exécuter l'action à tester (une seule action)
    modifiee = modifier_amende(db, amende, AmendeUpdate(payee=True))

    # Assert : vérifier le résultat attendu
    assert modifiee.payee is True
    assert modifiee.montant == Decimal("25.00")
```

- Le **nom** du test décrit le comportement attendu, en français.
- Un test **échoue** si la règle métier n'est plus respectée. C'est le but.
- Les exceptions attendues sont vérifiées avec `pytest.raises(...)` : le test passe seulement si
  l'erreur métier est levée.

---

## 5. Lien avec les diapos « Phase 4 : test et validation »

| Activité des diapos | Où dans la suite |
|---|---|
| **Activité 1** : identifier les types de tests | Ici, il s'agit de **tests unitaires** : une fonction ou un service isolé, sans réseau ni interface. Les tests d'intégration et de charge ne sont pas couverts. |
| **Activité 2** : concevoir des cas de test pour la connexion (action, données, résultat attendu, statut) | `test_authentification.py`, cas 1 à 6, documentés en tableau dans l'en-tête du fichier. |
| **Activité 3** : détecter et gérer les anomalies | Les anomalies de l'hôtel ont leur équivalent : une date de fin avant la date de début est refusée (`test_schema_refuse_une_date_de_retour_avant_la_date_d_emprunt`), un utilisateur qui voit la réservation d'un autre est bloqué (`test_adherent_ne_peut_pas_agir_sur_les_donnees_d_un_autre`, `test_chaque_adherent_ne_voit_que_ses_favoris`). |
| **Activité 4** : décision de validation | `uv run pytest` doit être vert avant toute validation. Un échec bloque la version. |
| **Activité 6** : tester une fonctionnalité de son projet | Modèle à reproduire : fabriques, un test par règle, un nom explicite, un commentaire par cas. |

---

## 6. Ajouter un test

1. Choisir le fichier de l'entité (`tests/test_<entite>.py`), ou en créer un.
2. Utiliser les fixtures `db` (session) et les fabriques de `tests/fabriques.py`.
3. Nommer la fonction `test_<comportement_attendu>` et commenter le cas (une ligne suffit).
4. Lancer `uv run pytest -k <mot_cle>` pour ne lancer que le nouveau test.

Exemple minimal :

```python
import pytest

from src.services.favori import DejaFavori, ajouter_favori
from tests.fabriques import creer_livre, creer_utilisateur


def test_favori_double_refuse_avec_un_message_clair(db):
    # Un adhérent ne peut pas ajouter deux fois le même livre à ses favoris.
    adherent = creer_utilisateur(db)
    livre = creer_livre(db)
    ajouter_favori(db, adherent, livre.id_livre)

    with pytest.raises(DejaFavori):
        ajouter_favori(db, adherent, livre.id_livre)
```

---

## 7. Limites connues

- **Base SQLite, pas MySQL.** Les règles métier sont testées sur SQLite. Certains comportements
  propres à MySQL/MariaDB (colonnes calculées persistées, index uniques partiels simulés) sont
  reproduits de façon approchée. Une validation finale sur MySQL reste utile avant une mise en production.
- **Une protection peut masquer une autre.** Par exemple, « un exemplaire déjà prêté ne peut pas
  être prêté » est protégé à la fois par le service et par un index unique en base. Si le contrôle du
  service est retiré, le test continue de passer, car l'index refuse quand même le second prêt.
  C'est voulu (défense en profondeur), mais cela veut dire qu'un test ne prouve pas à lui seul quelle couche agit.
- **Tests unitaires uniquement.** Les routes HTTP (`src/routers/`) et la validation de bout en bout
  ne sont pas couvertes ici. Pour cela, utiliser `/docs` ou la collection Postman (`docs/biblio.postman_collection.json`).
- **Pas de linter** configuré pour le backend.
