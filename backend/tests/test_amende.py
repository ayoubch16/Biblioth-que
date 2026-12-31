"""Tests unitaires : entité Amende (services/amende.py et schemas/emprunt.py).

Une amende est liée à un prêt. Règle métier : 5 DH par jour de retard (calcul fait côté appelant,
le service enregistre le montant reçu). Ces tests vérifient la création, le filtrage et le
paiement.
"""

from datetime import date
from decimal import Decimal

import pytest
from pydantic import ValidationError

from src.schemas.emprunt import AmendeCreate, AmendeUpdate
from src.services.amende import (
    EmpruntIntrouvable,
    creer_amende,
    lister_amendes,
    modifier_amende,
    obtenir_amende,
    supprimer_amende,
)
from tests.fabriques import creer_emprunt, creer_exemplaire, creer_livre, creer_utilisateur


def _pret_en_retard(db, adherent):
    """Prêt rendu après la date prévue : sert de base aux amendes de ces tests."""
    exemplaire = creer_exemplaire(db, creer_livre(db))
    return creer_emprunt(
        db,
        adherent,
        exemplaire,
        date_retour_prevue=date(2026, 2, 7),
        date_retour_effective=date(2026, 2, 12),  # 5 jours de retard
    )


def test_creer_amende_enregistre_le_montant_et_non_payee_par_defaut(db):
    # Cas nominal : 5 jours de retard x 5 DH = 25 DH, non payée à la création.
    emprunt = _pret_en_retard(db, creer_utilisateur(db))
    amende = creer_amende(db, AmendeCreate(id_emprunt=emprunt.id_emprunt, montant=Decimal("25.00")))

    assert amende.id_amende is not None
    assert amende.montant == Decimal("25.00")
    assert amende.payee is False


def test_creer_amende_refuse_un_emprunt_inconnu(db):
    # Une amende doit pointer vers un prêt existant.
    with pytest.raises(EmpruntIntrouvable):
        creer_amende(db, AmendeCreate(id_emprunt=999_999, montant=Decimal("10")))


def test_schema_refuse_un_montant_negatif():
    # Un montant d'amende ne peut pas être négatif (contrainte de schéma et de base).
    with pytest.raises(ValidationError):
        AmendeCreate(id_emprunt=1, montant=Decimal("-5"))


def test_marquer_l_amende_comme_payee(db):
    # Le paiement passe le drapeau "payee" à vrai, sans changer le montant.
    emprunt = _pret_en_retard(db, creer_utilisateur(db))
    amende = creer_amende(db, AmendeCreate(id_emprunt=emprunt.id_emprunt, montant=Decimal("25")))

    modifiee = modifier_amende(db, amende, AmendeUpdate(payee=True))
    assert modifiee.payee is True
    assert modifiee.montant == Decimal("25.00")


def test_modifier_amende_n_envoie_que_les_champs_fournis(db):
    # PATCH : un champ non envoyé ne doit pas être écrasé.
    emprunt = _pret_en_retard(db, creer_utilisateur(db))
    amende = creer_amende(db, AmendeCreate(id_emprunt=emprunt.id_emprunt, montant=Decimal("25")))

    modifier_amende(db, amende, AmendeUpdate(montant=Decimal("30")))
    assert amende.montant == Decimal("30.00")
    assert amende.payee is False  # inchangé


def test_lister_amendes_filtre_par_statut_de_paiement(db):
    # Filtre "payee" : on peut lister seulement les amendes impayées.
    emprunt = _pret_en_retard(db, creer_utilisateur(db))
    payee = creer_amende(db, AmendeCreate(id_emprunt=emprunt.id_emprunt, montant=Decimal("10")))
    creer_amende(db, AmendeCreate(id_emprunt=emprunt.id_emprunt, montant=Decimal("20")))
    modifier_amende(db, payee, AmendeUpdate(payee=True))

    impayees = lister_amendes(db, id_utilisateur=None, id_emprunt=None, payee=False)
    assert [a.montant for a in impayees] == [Decimal("20.00")]


def test_lister_amendes_filtre_par_utilisateur(db):
    # Un adhérent ne voit que les amendes liées à ses propres prêts.
    a = creer_utilisateur(db)
    b = creer_utilisateur(db)
    creer_amende(db, AmendeCreate(id_emprunt=_pret_en_retard(db, a).id_emprunt, montant=Decimal("5")))
    creer_amende(db, AmendeCreate(id_emprunt=_pret_en_retard(db, b).id_emprunt, montant=Decimal("7")))

    amendes_de_a = lister_amendes(db, id_utilisateur=a.id_utilisateur, id_emprunt=None, payee=None)
    assert len(amendes_de_a) == 1
    assert amendes_de_a[0].montant == Decimal("5.00")


def test_supprimer_amende(db):
    # Suppression : l'amende disparaît de la base.
    emprunt = _pret_en_retard(db, creer_utilisateur(db))
    amende = creer_amende(db, AmendeCreate(id_emprunt=emprunt.id_emprunt, montant=Decimal("5")))
    id_amende = amende.id_amende

    supprimer_amende(db, amende)
    assert obtenir_amende(db, id_amende) is None
