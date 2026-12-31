"""Tests unitaires : entité Emprunt (services/emprunt.py et schemas/emprunt.py).

Règles métier vérifiées :
- un prêt ne se fait que pour un compte actif et un exemplaire disponible ;
- un exemplaire ne peut avoir qu'un seul prêt actif à la fois ;
- la date de retour ne peut pas précéder la date d'emprunt ;
- un prêt rendu est clos (plus modifiable) ;
- un prêt avec amendes ne peut pas être supprimé.
"""

from datetime import date

import pytest
from pydantic import ValidationError

from src.models import Amende, Emprunt
from src.models.enums import StatutExemplaire
from src.schemas.emprunt import EmpruntCreate, EmpruntReturn, EmpruntUpdate
from src.services.emprunt import (
    DateInvalide,
    EmpruntAvecAmendes,
    EmpruntTermine,
    ExemplaireIndisponible,
    ExemplaireIntrouvable,
    UtilisateurIntrouvable,
    creer_emprunt,
    lister_emprunts,
    modifier_emprunt,
    obtenir_emprunt,
    retourner_emprunt,
    supprimer_emprunt,
)
from tests.fabriques import creer_emprunt as fabriquer_emprunt
from tests.fabriques import creer_exemplaire, creer_livre, creer_utilisateur

DATE_EMPRUNT = date(2026, 1, 10)
DATE_RETOUR = date(2026, 2, 7)  # 28 jours : durée standard d'un prêt


# --- Création ------------------------------------------------------------------------------------
def test_creer_emprunt_marque_l_exemplaire_comme_emprunte(db):
    # Cas nominal : le prêt est créé et l'exemplaire passe à "emprunte".
    adherent = creer_utilisateur(db)
    exemplaire = creer_exemplaire(db, creer_livre(db))

    donnees = EmpruntCreate(
        id_utilisateur=adherent.id_utilisateur,
        id_exemplaire=exemplaire.id_exemplaire,
        date_emprunt=DATE_EMPRUNT,
        date_retour_prevue=DATE_RETOUR,
    )
    emprunt = creer_emprunt(db, donnees)

    assert emprunt.id_emprunt is not None
    assert emprunt.date_retour_effective is None
    db.refresh(exemplaire)
    assert exemplaire.statut == StatutExemplaire.emprunte


def test_creer_emprunt_refuse_un_compte_desactive(db):
    # Un compte désactivé ne peut pas emprunter.
    inactif = creer_utilisateur(db, actif=False)
    exemplaire = creer_exemplaire(db, creer_livre(db))
    donnees = EmpruntCreate(
        id_utilisateur=inactif.id_utilisateur,
        id_exemplaire=exemplaire.id_exemplaire,
        date_emprunt=DATE_EMPRUNT,
        date_retour_prevue=DATE_RETOUR,
    )
    with pytest.raises(UtilisateurIntrouvable):
        creer_emprunt(db, donnees)


def test_creer_emprunt_refuse_un_exemplaire_inconnu(db):
    # Identifiant d'exemplaire inexistant : erreur "introuvable".
    adherent = creer_utilisateur(db)
    donnees = EmpruntCreate(
        id_utilisateur=adherent.id_utilisateur,
        id_exemplaire=999_999,
        date_emprunt=DATE_EMPRUNT,
        date_retour_prevue=DATE_RETOUR,
    )
    with pytest.raises(ExemplaireIntrouvable):
        creer_emprunt(db, donnees)


def test_creer_emprunt_refuse_un_exemplaire_deja_prete(db):
    # Un exemplaire déjà emprunté ne peut pas être prêté une seconde fois.
    premier = creer_utilisateur(db)
    second = creer_utilisateur(db)
    exemplaire = creer_exemplaire(db, creer_livre(db))
    fabriquer_emprunt(db, premier, exemplaire)  # exemplaire maintenant "emprunte"

    donnees = EmpruntCreate(
        id_utilisateur=second.id_utilisateur,
        id_exemplaire=exemplaire.id_exemplaire,
        date_emprunt=DATE_EMPRUNT,
        date_retour_prevue=DATE_RETOUR,
    )
    with pytest.raises(ExemplaireIndisponible):
        creer_emprunt(db, donnees)


def test_schema_refuse_une_date_de_retour_avant_la_date_d_emprunt():
    # Validation d'entrée : la date prévue de retour doit être après l'emprunt.
    with pytest.raises(ValidationError):
        EmpruntCreate(
            id_utilisateur=1,
            id_exemplaire=1,
            date_emprunt=DATE_EMPRUNT,
            date_retour_prevue=date(2026, 1, 1),
        )


# --- Retour --------------------------------------------------------------------------------------
def test_retourner_emprunt_libere_l_exemplaire(db):
    # Cas nominal : le retour enregistre la date et remet l'exemplaire "disponible".
    adherent = creer_utilisateur(db)
    exemplaire = creer_exemplaire(db, creer_livre(db))
    emprunt = fabriquer_emprunt(db, adherent, exemplaire)

    rendu = retourner_emprunt(db, emprunt, EmpruntReturn(date_retour_effective=date(2026, 2, 1)))

    assert rendu.date_retour_effective == date(2026, 2, 1)
    db.refresh(exemplaire)
    assert exemplaire.statut == StatutExemplaire.disponible


def test_retourner_un_emprunt_deja_rendu_est_refuse(db):
    # Un prêt clos ne peut pas être rendu une seconde fois.
    adherent = creer_utilisateur(db)
    exemplaire = creer_exemplaire(db, creer_livre(db))
    emprunt = fabriquer_emprunt(db, adherent, exemplaire, date_retour_effective=date(2026, 2, 1))

    with pytest.raises(EmpruntTermine):
        retourner_emprunt(db, emprunt, EmpruntReturn(date_retour_effective=date(2026, 2, 2)))


def test_retour_avant_la_date_d_emprunt_est_refuse(db):
    # Incohérence temporelle : on ne peut pas rendre un livre avant de l'avoir emprunté.
    adherent = creer_utilisateur(db)
    exemplaire = creer_exemplaire(db, creer_livre(db))
    emprunt = fabriquer_emprunt(db, adherent, exemplaire)

    with pytest.raises(DateInvalide):
        retourner_emprunt(db, emprunt, EmpruntReturn(date_retour_effective=date(2026, 1, 1)))


# --- Modification --------------------------------------------------------------------------------
def test_modifier_la_date_de_retour_prevue(db):
    # Cas nominal : on peut repousser la date prévue de retour.
    adherent = creer_utilisateur(db)
    emprunt = fabriquer_emprunt(db, adherent, creer_exemplaire(db, creer_livre(db)))

    mis_a_jour = modifier_emprunt(db, emprunt, EmpruntUpdate(date_retour_prevue=date(2026, 3, 1)))
    assert mis_a_jour.date_retour_prevue == date(2026, 3, 1)


def test_modifier_avec_une_date_avant_l_emprunt_est_refuse(db):
    # La nouvelle date prévue ne peut pas précéder la date d'emprunt.
    adherent = creer_utilisateur(db)
    emprunt = fabriquer_emprunt(db, adherent, creer_exemplaire(db, creer_livre(db)))
    with pytest.raises(DateInvalide):
        modifier_emprunt(db, emprunt, EmpruntUpdate(date_retour_prevue=date(2025, 12, 1)))


def test_modifier_un_emprunt_clos_est_refuse(db):
    # Un prêt rendu est définitif : on ne peut plus changer sa date.
    adherent = creer_utilisateur(db)
    emprunt = fabriquer_emprunt(db, adherent, creer_exemplaire(db, creer_livre(db)), date_retour_effective=date(2026, 2, 1))
    with pytest.raises(EmpruntTermine):
        modifier_emprunt(db, emprunt, EmpruntUpdate(date_retour_prevue=date(2026, 3, 1)))


def test_schema_refuse_d_envoyer_date_retour_prevue_a_null():
    # Champ obligatoire en base : on peut l'omettre, mais pas l'envoyer à null.
    with pytest.raises(ValidationError):
        EmpruntUpdate(date_retour_prevue=None)


# --- Suppression ---------------------------------------------------------------------------------
def test_supprimer_un_emprunt_ouvert_libere_l_exemplaire(db):
    # Supprimer un prêt en cours remet l'exemplaire disponible.
    adherent = creer_utilisateur(db)
    exemplaire = creer_exemplaire(db, creer_livre(db))
    emprunt = fabriquer_emprunt(db, adherent, exemplaire)
    id_emprunt = emprunt.id_emprunt

    supprimer_emprunt(db, emprunt)

    assert obtenir_emprunt(db, id_emprunt) is None
    db.refresh(exemplaire)
    assert exemplaire.statut == StatutExemplaire.disponible


def test_supprimer_un_emprunt_avec_amende_est_refuse(db):
    # Pour ne pas laisser d'amendes orphelines, un prêt qui a une amende ne se supprime pas.
    adherent = creer_utilisateur(db)
    emprunt = fabriquer_emprunt(db, adherent, creer_exemplaire(db, creer_livre(db)))
    db.add(Amende(id_emprunt=emprunt.id_emprunt, montant=50))
    db.commit()

    with pytest.raises(EmpruntAvecAmendes):
        supprimer_emprunt(db, emprunt)


# --- Lecture -------------------------------------------------------------------------------------
def test_lister_emprunts_filtre_par_utilisateur(db):
    # Chaque adhérent ne voit que ses propres prêts quand on filtre par utilisateur.
    a = creer_utilisateur(db)
    b = creer_utilisateur(db)
    livre = creer_livre(db)
    fabriquer_emprunt(db, a, creer_exemplaire(db, livre))
    fabriquer_emprunt(db, b, creer_exemplaire(db, livre))

    prets_de_a = lister_emprunts(db, a.id_utilisateur)
    assert len(prets_de_a) == 1
    assert prets_de_a[0].id_utilisateur == a.id_utilisateur
    # Sans filtre (vue staff), tous les prêts sont renvoyés.
    assert len(lister_emprunts(db, None)) == 2


def test_emprunt_dure_28_jours_par_defaut_dans_les_donnees_de_test(db):
    # Vérifie la règle métier "28 jours" à partir des dates de la fabrique.
    emprunt: Emprunt = fabriquer_emprunt(db, creer_utilisateur(db), creer_exemplaire(db, creer_livre(db)))
    assert (emprunt.date_retour_prevue - emprunt.date_emprunt).days == 28
