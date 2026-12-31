"""Tests unitaires : entités Exemplaire (services/exemplaire.py) et Favori (services/favori.py).

Exemplaire : un exemplaire physique d'un livre, identifié par un code-barres unique.
Favori : un livre ajouté aux favoris d'un adhérent ; une seule fois par couple (adhérent, livre).
"""

import pytest
from pydantic import ValidationError

from src.models.enums import EtatExemplaire, StatutExemplaire
from src.schemas.catalogue import ExemplaireCreate, ExemplaireUpdate
from src.services.exemplaire import (
    CodeBarreDejaUtilise,
    ExemplaireUtilise,
    LivreIntrouvable as ExemplaireLivreIntrouvable,
    creer_exemplaire,
    lister_exemplaires,
    modifier_exemplaire,
    obtenir_exemplaire,
    supprimer_exemplaire,
)
from src.services.favori import (
    DejaFavori,
    FavoriIntrouvable,
    LivreIntrouvable as FavoriLivreIntrouvable,
    ajouter_favori,
    lister_favoris,
    retirer_favori,
)
from tests.fabriques import creer_emprunt, creer_exemplaire as fabriquer_exemplaire
from tests.fabriques import creer_livre, creer_utilisateur


# === EXEMPLAIRE ===================================================================================
def test_creer_exemplaire_avec_valeurs_par_defaut(db):
    # Cas nominal : état "bon" et statut "disponible" par défaut.
    livre = creer_livre(db)
    exemplaire = creer_exemplaire(
        db, ExemplaireCreate(code_barre="CB-0001", id_livre=livre.id_livre)
    )
    assert exemplaire.etat == EtatExemplaire.bon
    assert exemplaire.statut == StatutExemplaire.disponible


def test_creer_exemplaire_refuse_un_livre_inconnu(db):
    # Un exemplaire doit appartenir à un livre existant.
    with pytest.raises(ExemplaireLivreIntrouvable):
        creer_exemplaire(db, ExemplaireCreate(code_barre="CB-X", id_livre=999_999))


def test_creer_exemplaire_refuse_un_code_barre_deja_pris(db):
    # Le code-barres est unique : deux exemplaires ne peuvent pas partager le même.
    livre = creer_livre(db)
    creer_exemplaire(db, ExemplaireCreate(code_barre="CB-DOUBLE", id_livre=livre.id_livre))
    with pytest.raises(CodeBarreDejaUtilise):
        creer_exemplaire(db, ExemplaireCreate(code_barre="CB-DOUBLE", id_livre=livre.id_livre))


def test_schema_refuse_un_etat_inconnu():
    # Seuls les états prévus (neuf, bon, use, abime) sont acceptés.
    with pytest.raises(ValidationError):
        ExemplaireCreate(code_barre="CB", id_livre=1, etat="casse")


def test_modifier_exemplaire_garder_son_propre_code_barre_est_permis(db):
    # Réenregistrer le même code-barres sur le même exemplaire ne doit pas être une erreur.
    exemplaire = fabriquer_exemplaire(db, creer_livre(db), code_barre="CB-SELF")
    modifie = modifier_exemplaire(db, exemplaire, ExemplaireUpdate(code_barre="CB-SELF", etat="use"))
    assert modifie.etat == EtatExemplaire.use


def test_modifier_exemplaire_vers_un_code_barre_d_un_autre_est_refuse(db):
    # Prendre le code-barres d'un autre exemplaire est interdit.
    livre = creer_livre(db)
    fabriquer_exemplaire(db, livre, code_barre="CB-A")
    b = fabriquer_exemplaire(db, livre, code_barre="CB-B")
    with pytest.raises(CodeBarreDejaUtilise):
        modifier_exemplaire(db, b, ExemplaireUpdate(code_barre="CB-A"))


def test_supprimer_exemplaire_jamais_prete_est_permis(db):
    # Un exemplaire sans historique de prêt peut être supprimé.
    exemplaire = fabriquer_exemplaire(db, creer_livre(db))
    id_exemplaire = exemplaire.id_exemplaire
    supprimer_exemplaire(db, exemplaire)
    assert obtenir_exemplaire(db, id_exemplaire) is None


def test_supprimer_exemplaire_deja_prete_est_refuse(db):
    # L'historique des prêts est conservé : un exemplaire déjà prêté ne se supprime pas.
    exemplaire = fabriquer_exemplaire(db, creer_livre(db))
    creer_emprunt(db, creer_utilisateur(db), exemplaire, date_retour_effective=None)

    with pytest.raises(ExemplaireUtilise):
        supprimer_exemplaire(db, exemplaire)


def test_lister_exemplaires_filtre_par_livre(db):
    # Lister les exemplaires d'un seul livre.
    livre_a = creer_livre(db)
    livre_b = creer_livre(db)
    fabriquer_exemplaire(db, livre_a)
    fabriquer_exemplaire(db, livre_a)
    fabriquer_exemplaire(db, livre_b)

    assert len(lister_exemplaires(db, livre_a.id_livre)) == 2
    assert len(lister_exemplaires(db)) == 3


# === FAVORI =======================================================================================
def test_ajouter_un_favori(db):
    # Cas nominal : le livre est ajouté aux favoris avec une date d'ajout.
    adherent = creer_utilisateur(db)
    livre = creer_livre(db)
    favori = ajouter_favori(db, adherent, livre.id_livre)

    assert favori.id_utilisateur == adherent.id_utilisateur
    assert favori.id_livre == livre.id_livre
    assert favori.date_ajout is not None


def test_ajouter_deux_fois_le_meme_favori_est_refuse(db):
    # Clé composite (adhérent, livre) : pas de doublon.
    adherent = creer_utilisateur(db)
    livre = creer_livre(db)
    ajouter_favori(db, adherent, livre.id_livre)
    with pytest.raises(DejaFavori):
        ajouter_favori(db, adherent, livre.id_livre)


def test_ajouter_un_favori_pour_un_livre_inconnu_est_refuse(db):
    # Impossible d'ajouter aux favoris un livre qui n'existe pas.
    with pytest.raises(FavoriLivreIntrouvable):
        ajouter_favori(db, creer_utilisateur(db), 999_999)


def test_retirer_un_favori_inexistant_est_refuse(db):
    # Retirer un favori qui n'a jamais été ajouté : erreur "introuvable".
    with pytest.raises(FavoriIntrouvable):
        retirer_favori(db, creer_utilisateur(db), creer_livre(db).id_livre)


def test_retirer_un_favori(db):
    # Cas nominal : le favori est retiré de la liste de l'adhérent.
    adherent = creer_utilisateur(db)
    livre = creer_livre(db)
    ajouter_favori(db, adherent, livre.id_livre)

    retirer_favori(db, adherent, livre.id_livre)
    assert lister_favoris(db, adherent) == []


def test_chaque_adherent_ne_voit_que_ses_favoris(db):
    # Confidentialité : la liste d'un adhérent ne contient jamais les favoris d'un autre.
    a = creer_utilisateur(db)
    b = creer_utilisateur(db)
    livre = creer_livre(db)
    ajouter_favori(db, a, livre.id_livre)
    ajouter_favori(db, b, creer_livre(db).id_livre)

    favoris_de_a = lister_favoris(db, a)
    assert len(favoris_de_a) == 1
    assert favoris_de_a[0].id_utilisateur == a.id_utilisateur


def test_les_favoris_les_plus_recents_sont_listes_en_premier(db):
    # Tri : le favori ajouté en dernier apparaît en premier.
    adherent = creer_utilisateur(db)
    premier = creer_livre(db)
    second = creer_livre(db)
    ajouter_favori(db, adherent, premier.id_livre)
    ajouter_favori(db, adherent, second.id_livre)

    liste = lister_favoris(db, adherent)
    # Les deux ajouts ont lieu dans la même seconde : le tri secondaire sur id_livre décroissant
    # départage les égalités, donc le plus grand identifiant passe en premier.
    assert [f.id_livre for f in liste] == sorted([premier.id_livre, second.id_livre], reverse=True)
