"""Tests unitaires : entités du catalogue (Categorie, Editeur, Auteur, Livre).

Ces quatre entités décrivent le fonds de la bibliothèque. Règles vérifiées :
- une catégorie ne peut pas exister deux fois, sans tenir compte de la casse ;
- un éditeur ou une catégorie utilisés par un livre ne peuvent pas être supprimés ;
- un auteur peut être supprimé : ses liens avec les livres disparaissent avec lui ;
- un livre a un ISBN unique (10 ou 13 chiffres) et référence des entités existantes ;
- un livre utilisé par un prêt, une réservation ou une commande ne peut pas être supprimé.
"""

import pytest
from pydantic import ValidationError
from sqlalchemy import select

from src.models import Livre
from src.models.livre_auteur import livre_auteur
from src.schemas.catalogue import (
    AuteurCreate,
    AuteurUpdate,
    CategorieCreate,
    CategorieUpdate,
    EditeurCreate,
    EditeurUpdate,
    LivreCreate,
    LivreUpdate,
)
from src.services.auteur import creer_auteur, modifier_auteur, obtenir_auteur, supprimer_auteur
from src.services.categorie import (
    CategorieDejaExistante,
    CategorieUtilisee,
    creer_categorie,
    lister_categories,
    modifier_categorie,
    supprimer_categorie,
)
from src.services.editeur import (
    EditeurUtilise,
    creer_editeur,
    modifier_editeur,
    obtenir_editeur,
    supprimer_editeur,
)
from src.services.livre import (
    IsbnDejaUtilise,
    LivreUtilise,
    ReferenceIntrouvable,
    creer_livre,
    modifier_livre,
    obtenir_livre,
    supprimer_livre,
)
from src.services.reservation import creer_reservation
from tests.fabriques import (
    creer_auteur as fabriquer_auteur,
    creer_categorie as fabriquer_categorie,
    creer_editeur as fabriquer_editeur,
    creer_exemplaire,
    creer_livre as fabriquer_livre,
    creer_utilisateur,
)


# === CATEGORIE ====================================================================================
def test_creer_categorie(db):
    # Cas nominal : la catégorie est créée avec son identifiant.
    categorie = creer_categorie(db, CategorieCreate(nom_fr="Roman"))
    assert categorie.id_categorie is not None
    assert categorie.nom_fr == "Roman"


def test_categorie_en_double_ignore_la_casse(db):
    # "Roman" et "roman" sont la même catégorie : la deuxième création est refusée.
    creer_categorie(db, CategorieCreate(nom_fr="Roman"))
    with pytest.raises(CategorieDejaExistante):
        creer_categorie(db, CategorieCreate(nom_fr="roman"))


def test_renommer_une_categorie_vers_le_nom_d_une_autre_est_refuse(db):
    # Renommer en un nom déjà pris (casse ignorée) doit échouer.
    creer_categorie(db, CategorieCreate(nom_fr="Poésie"))
    b = creer_categorie(db, CategorieCreate(nom_fr="Théâtre"))
    with pytest.raises(CategorieDejaExistante):
        modifier_categorie(db, b, CategorieUpdate(nom_fr="POÉSIE"))


def test_renommer_une_categorie_avec_son_propre_nom_est_permis(db):
    # Un nom identique au sien (même casse) n'est pas un doublon.
    categorie = creer_categorie(db, CategorieCreate(nom_fr="Science"))
    modifiee = modifier_categorie(db, categorie, CategorieUpdate(nom_fr="Science"))
    assert modifiee.nom_fr == "Science"


def test_supprimer_une_categorie_utilisee_par_un_livre_est_refuse(db):
    # Une catégorie encore utilisée par un livre ne peut pas être supprimée.
    categorie = fabriquer_categorie(db)
    fabriquer_livre(db, categorie=categorie)
    with pytest.raises(CategorieUtilisee):
        supprimer_categorie(db, categorie)


def test_lister_categories_renvoie_toutes_les_categories(db):
    fabriquer_categorie(db)
    fabriquer_categorie(db)
    assert len(lister_categories(db)) == 2


def test_schema_categorie_refuse_un_nom_vide():
    # Le nom est obligatoire : une chaîne vide est refusée.
    with pytest.raises(ValidationError):
        CategorieCreate(nom_fr="")


# === EDITEUR ======================================================================================
def test_creer_editeur_avec_son_pays(db):
    # Cas nominal : nom et pays sont enregistrés.
    editeur = creer_editeur(db, EditeurCreate(nom_fr="Gallimard", pays="France"))
    assert editeur.id_editeur is not None
    assert editeur.pays == "France"


def test_modifier_editeur_ne_change_que_les_champs_envoyes(db):
    # PATCH : le pays n'est pas écrasé si on ne l'envoie pas.
    editeur = creer_editeur(db, EditeurCreate(nom_fr="Ancien nom", pays="Maroc"))
    modifie = modifier_editeur(db, editeur, EditeurUpdate(nom_fr="Nouveau nom"))
    assert modifie.nom_fr == "Nouveau nom"
    assert modifie.pays == "Maroc"


def test_supprimer_editeur_utilise_par_un_livre_est_refuse(db):
    # Un éditeur lié à au moins un livre ne peut pas être supprimé.
    editeur = fabriquer_editeur(db)
    fabriquer_livre(db, editeur=editeur)
    with pytest.raises(EditeurUtilise):
        supprimer_editeur(db, editeur)


def test_supprimer_editeur_sans_livre(db):
    # Un éditeur sans livre peut être supprimé.
    editeur = fabriquer_editeur(db)
    id_editeur = editeur.id_editeur
    supprimer_editeur(db, editeur)
    assert obtenir_editeur(db, id_editeur) is None


def test_schema_editeur_refuse_un_nom_trop_long():
    # Limite de longueur du nom : 150 caractères maximum.
    with pytest.raises(ValidationError):
        EditeurCreate(nom_fr="x" * 151)


# === AUTEUR =======================================================================================
def test_creer_auteur(db):
    # Cas nominal : l'auteur est créé avec ses champs.
    auteur = creer_auteur(db, AuteurCreate(nom_fr="Camus", prenom_fr="Albert", nationalite="Française"))
    assert auteur.id_auteur is not None
    assert auteur.nationalite == "Française"


def test_modifier_auteur(db):
    # Modification partielle d'un auteur.
    auteur = fabriquer_auteur(db, nom_fr="Ancien")
    modifie = modifier_auteur(db, auteur, AuteurUpdate(nom_fr="Nouveau"))
    assert modifie.nom_fr == "Nouveau"


def test_supprimer_auteur_retire_ses_liens_avec_les_livres(db):
    # Un auteur supprimé ne doit plus apparaître dans la table de liaison livre_auteur.
    auteur = fabriquer_auteur(db)
    livre = fabriquer_livre(db, auteurs=[auteur])
    id_auteur = auteur.id_auteur
    assert db.execute(select(livre_auteur).where(livre_auteur.c.id_auteur == id_auteur)).first() is not None

    supprimer_auteur(db, auteur)

    assert obtenir_auteur(db, id_auteur) is None
    assert db.execute(select(livre_auteur).where(livre_auteur.c.id_auteur == id_auteur)).first() is None
    # Le livre, lui, existe toujours.
    assert obtenir_livre(db, livre.id_livre) is not None


# === LIVRE ========================================================================================
def test_creer_livre_avec_auteurs_et_references(db):
    # Cas nominal : livre lié à un éditeur, une catégorie et un auteur existants.
    editeur = fabriquer_editeur(db)
    categorie = fabriquer_categorie(db)
    auteur = fabriquer_auteur(db)

    livre = creer_livre(
        db,
        LivreCreate(
            isbn="9782070360024",
            titre_fr="L'Étranger",
            id_editeur=editeur.id_editeur,
            id_categorie=categorie.id_categorie,
            auteur_ids=[auteur.id_auteur],
            prix_vente="59.90",
        ),
    )

    assert livre.titre_fr == "L'Étranger"
    assert livre.editeur.id_editeur == editeur.id_editeur
    assert [a.id_auteur for a in livre.auteurs] == [auteur.id_auteur]


def test_creer_livre_refuse_un_isbn_deja_utilise(db):
    # L'ISBN est unique : un second livre avec le même ISBN est refusé.
    creer_livre(db, LivreCreate(isbn="9782070360024", titre_fr="Un"))
    with pytest.raises(IsbnDejaUtilise):
        creer_livre(db, LivreCreate(isbn="9782070360024", titre_fr="Deux"))


def test_creer_livre_refuse_un_editeur_inconnu(db):
    # Référence vers un éditeur inexistant : erreur de référence, avec un message clair.
    with pytest.raises(ReferenceIntrouvable, match="Éditeur"):
        creer_livre(db, LivreCreate(isbn="9782070360024", titre_fr="X", id_editeur=999_999))


def test_creer_livre_refuse_un_auteur_inconnu(db):
    # Si un seul des auteurs demandés n'existe pas, toute la création est refusée.
    auteur = fabriquer_auteur(db)
    with pytest.raises(ReferenceIntrouvable, match="auteurs"):
        creer_livre(
            db,
            LivreCreate(isbn="9782070360024", titre_fr="X", auteur_ids=[auteur.id_auteur, 999_999]),
        )


@pytest.mark.parametrize("isbn_invalide", ["123", "abcdefghij", "97820703600241"])
def test_schema_refuse_un_isbn_mal_forme(isbn_invalide):
    # ISBN attendu : 10 ou 13 chiffres, sans tirets ni lettres.
    with pytest.raises(ValidationError):
        LivreCreate(isbn=isbn_invalide, titre_fr="X")


def test_schema_accepte_un_isbn_10_chiffres():
    # Un ISBN-10 (10 chiffres) est valide.
    assert LivreCreate(isbn="2070360024", titre_fr="X").isbn == "2070360024"


def test_modifier_livre_remplace_la_liste_des_auteurs(db):
    # Quand auteur_ids est envoyé, la liste des auteurs est remplacée (pas ajoutée).
    ancien = fabriquer_auteur(db, nom_fr="Ancien")
    nouveau = fabriquer_auteur(db, nom_fr="Nouveau")
    livre = fabriquer_livre(db, auteurs=[ancien])

    modifie = modifier_livre(db, livre, LivreUpdate(auteur_ids=[nouveau.id_auteur]))
    assert [a.id_auteur for a in modifie.auteurs] == [nouveau.id_auteur]


def test_supprimer_livre_sans_historique(db):
    # Un livre sans prêt, réservation ni commande peut être supprimé.
    livre = fabriquer_livre(db)
    id_livre = livre.id_livre
    supprimer_livre(db, livre)
    assert db.get(Livre, id_livre) is None


def test_supprimer_livre_avec_une_reservation_est_refuse(db):
    # Un livre réservé ne peut pas être supprimé (l'historique serait perdu).
    livre = fabriquer_livre(db)
    creer_reservation(db, creer_utilisateur(db).id_utilisateur, livre.id_livre)
    with pytest.raises(LivreUtilise):
        supprimer_livre(db, livre)


def test_supprimer_livre_avec_des_exemplaires_empruntes_est_refuse(db):
    # Un livre dont un exemplaire a été emprunté est protégé par l'historique des prêts.
    from tests.fabriques import creer_emprunt

    livre = fabriquer_livre(db)
    exemplaire = creer_exemplaire(db, livre)
    creer_emprunt(db, creer_utilisateur(db), exemplaire)
    with pytest.raises(LivreUtilise):
        supprimer_livre(db, livre)
