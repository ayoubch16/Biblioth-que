"""Tests unitaires : entité Réservation (services/reservation.py).

Règles métier vérifiées :
- un adhérent ne peut avoir qu'une réservation active (en attente ou prête) par livre ;
- une réservation peut être annulée, puis refaite ;
- une réservation "honorée" est définitive : ni modifiée, ni supprimée ;
- la réservation d'un livre inconnu est refusée.
"""

import pytest

from src.models.enums import StatutReservation
from src.schemas.emprunt import ReservationUpdate
from src.services.reservation import (
    LivreIntrouvable,
    ReservationDejaActive,
    ReservationHonoree,
    creer_reservation,
    lister_reservations,
    modifier_reservation,
    obtenir_reservation,
    supprimer_reservation,
)
from tests.fabriques import creer_livre, creer_utilisateur


def test_creer_reservation_est_en_attente_par_defaut(db):
    # Cas nominal : une réservation démarre en attente.
    adherent = creer_utilisateur(db)
    livre = creer_livre(db)

    reservation = creer_reservation(db, adherent.id_utilisateur, livre.id_livre)

    assert reservation.id_reservation is not None
    assert reservation.statut == StatutReservation.en_attente
    assert reservation.date_reservation is not None


def test_creer_reservation_refuse_un_livre_inconnu(db):
    # Réserver un livre qui n'existe pas doit échouer proprement.
    adherent = creer_utilisateur(db)
    with pytest.raises(LivreIntrouvable):
        creer_reservation(db, adherent.id_utilisateur, 999_999)


def test_une_seule_reservation_active_par_livre_et_par_adherent(db):
    # Deuxième réservation du même livre par le même adhérent : refusée.
    adherent = creer_utilisateur(db)
    livre = creer_livre(db)
    creer_reservation(db, adherent.id_utilisateur, livre.id_livre)

    with pytest.raises(ReservationDejaActive):
        creer_reservation(db, adherent.id_utilisateur, livre.id_livre)


def test_deux_adherents_peuvent_reserver_le_meme_livre(db):
    # La règle porte sur un couple (adhérent, livre) : d'autres adhérents peuvent aussi réserver.
    livre = creer_livre(db)
    creer_reservation(db, creer_utilisateur(db).id_utilisateur, livre.id_livre)
    autre = creer_reservation(db, creer_utilisateur(db).id_utilisateur, livre.id_livre)
    assert autre.statut == StatutReservation.en_attente


def test_annuler_puis_refaire_une_reservation_est_possible(db):
    # Une réservation annulée ne bloque plus : on peut en refaire une.
    adherent = creer_utilisateur(db)
    livre = creer_livre(db)
    premiere = creer_reservation(db, adherent.id_utilisateur, livre.id_livre)

    modifier_reservation(db, premiere, ReservationUpdate(statut="annulee"))
    nouvelle = creer_reservation(db, adherent.id_utilisateur, livre.id_livre)

    assert nouvelle.id_reservation != premiere.id_reservation


def test_passer_une_reservation_a_prete(db):
    # Le personnel marque la réservation "prête" quand le livre est mis de côté.
    adherent = creer_utilisateur(db)
    reservation = creer_reservation(db, adherent.id_utilisateur, creer_livre(db).id_livre)

    modifiee = modifier_reservation(db, reservation, ReservationUpdate(statut="prete"))
    assert modifiee.statut == StatutReservation.prete


def test_reservation_honoree_ne_peut_plus_etre_modifiee(db):
    # "Honorée" est un état final : aucune modification n'est acceptée.
    adherent = creer_utilisateur(db)
    reservation = creer_reservation(db, adherent.id_utilisateur, creer_livre(db).id_livre)
    modifier_reservation(db, reservation, ReservationUpdate(statut="honoree"))

    with pytest.raises(ReservationHonoree):
        modifier_reservation(db, reservation, ReservationUpdate(statut="annulee"))


def test_reservation_honoree_ne_peut_pas_etre_supprimee(db):
    # Garder la trace des réservations honorées : impossible à supprimer.
    adherent = creer_utilisateur(db)
    reservation = creer_reservation(db, adherent.id_utilisateur, creer_livre(db).id_livre)
    modifier_reservation(db, reservation, ReservationUpdate(statut="honoree"))

    with pytest.raises(ReservationHonoree):
        supprimer_reservation(db, reservation)


def test_supprimer_une_reservation_en_attente(db):
    # Une réservation non honorée peut être supprimée.
    adherent = creer_utilisateur(db)
    reservation = creer_reservation(db, adherent.id_utilisateur, creer_livre(db).id_livre)
    id_reservation = reservation.id_reservation

    supprimer_reservation(db, reservation)
    assert obtenir_reservation(db, id_reservation) is None


def test_lister_reservations_filtre_par_adherent(db):
    # Chaque adhérent ne voit que ses réservations quand on filtre.
    a = creer_utilisateur(db)
    b = creer_utilisateur(db)
    creer_reservation(db, a.id_utilisateur, creer_livre(db).id_livre)
    creer_reservation(db, b.id_utilisateur, creer_livre(db).id_livre)

    assert len(lister_reservations(db, a.id_utilisateur)) == 1
    assert len(lister_reservations(db, None)) == 2
