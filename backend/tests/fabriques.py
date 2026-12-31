"""Fabriques : fonctions qui créent des objets de test valides, une par entité.

Pourquoi : chaque test a besoin de données de départ (un adhérent, un livre, un exemplaire...).
Plutôt que de répéter ces créations partout, on les centralise ici. Chaque test ne fournit que
les valeurs utiles à ce qu'il vérifie, les autres prennent une valeur par défaut valide.

Les fabriques écrivent directement en base via la session `db` (sans passer par les services),
pour que le test isole bien le service qu'il veut vérifier.
"""

import itertools
from datetime import date

from sqlalchemy.orm import Session

from src.core.security import hash_password
from src.models import (
    Auteur,
    Categorie,
    Editeur,
    Emprunt,
    Exemplaire,
    Livre,
    Utilisateur,
)
from src.models.enums import Role, StatutExemplaire

# Mot de passe de test. Respecte la règle de longueur (8 à 72 octets) des schémas.
MOT_DE_PASSE_TEST = "MotDePasse123"

# Compteurs pour fabriquer des valeurs uniques (emails, codes-barres...) sans collision entre objets.
_compteur = itertools.count(1)


def _suivant() -> int:
    return next(_compteur)


def creer_utilisateur(
    db: Session,
    *,
    role: Role = Role.adherent,
    actif: bool = True,
    email: str | None = None,
    doit_changer_mot_de_passe: bool = False,
) -> Utilisateur:
    """Crée un compte. Le mot de passe est haché comme en production (MOT_DE_PASSE_TEST)."""
    n = _suivant()
    utilisateur = Utilisateur(
        nom_fr=f"Nom{n}",
        prenom_fr=f"Prenom{n}",
        email=email or f"utilisateur{n}@test.ma",
        mot_de_passe_hash=hash_password(MOT_DE_PASSE_TEST),
        role=role,
        actif=actif,
        doit_changer_mot_de_passe=doit_changer_mot_de_passe,
    )
    db.add(utilisateur)
    db.commit()
    db.refresh(utilisateur)
    return utilisateur


def creer_editeur(db: Session, *, nom_fr: str | None = None) -> Editeur:
    n = _suivant()
    editeur = Editeur(nom_fr=nom_fr or f"Editeur {n}", pays="Maroc")
    db.add(editeur)
    db.commit()
    db.refresh(editeur)
    return editeur


def creer_categorie(db: Session, *, nom_fr: str | None = None) -> Categorie:
    n = _suivant()
    categorie = Categorie(nom_fr=nom_fr or f"Categorie {n}")
    db.add(categorie)
    db.commit()
    db.refresh(categorie)
    return categorie


def creer_auteur(db: Session, *, nom_fr: str = "Saint-Exupery") -> Auteur:
    auteur = Auteur(nom_fr=nom_fr, prenom_fr="Antoine", nationalite="Française")
    db.add(auteur)
    db.commit()
    db.refresh(auteur)
    return auteur


def creer_livre(
    db: Session,
    *,
    isbn: str | None = None,
    titre_fr: str = "Le Petit Prince",
    quantite_totale: int = 1,
    editeur: Editeur | None = None,
    categorie: Categorie | None = None,
    auteurs: list[Auteur] | None = None,
) -> Livre:
    # ISBN-13 à 13 chiffres. Le compteur évite les doublons (la colonne isbn est unique).
    n = _suivant()
    livre = Livre(
        isbn=isbn or f"978{n:010d}",
        titre_fr=titre_fr,
        quantite_totale=quantite_totale,
        editeur=editeur,
        categorie=categorie,
        auteurs=auteurs or [],
    )
    db.add(livre)
    db.commit()
    db.refresh(livre)
    return livre


def creer_exemplaire(
    db: Session,
    livre: Livre,
    *,
    code_barre: str | None = None,
    statut: StatutExemplaire = StatutExemplaire.disponible,
) -> Exemplaire:
    exemplaire = Exemplaire(
        code_barre=code_barre or f"EX-{_suivant():06d}",
        id_livre=livre.id_livre,
        statut=statut,
    )
    db.add(exemplaire)
    db.commit()
    db.refresh(exemplaire)
    return exemplaire


def creer_emprunt(
    db: Session,
    utilisateur: Utilisateur,
    exemplaire: Exemplaire,
    *,
    date_emprunt: date = date(2026, 1, 10),
    date_retour_prevue: date = date(2026, 2, 7),  # 28 jours après l'emprunt : durée d'un prêt
    date_retour_effective: date | None = None,
) -> Emprunt:
    """Crée un emprunt et marque l'exemplaire comme emprunté, comme le fait le service."""
    emprunt = Emprunt(
        id_utilisateur=utilisateur.id_utilisateur,
        id_exemplaire=exemplaire.id_exemplaire,
        date_emprunt=date_emprunt,
        date_retour_prevue=date_retour_prevue,
        date_retour_effective=date_retour_effective,
    )
    if date_retour_effective is None:
        exemplaire.statut = StatutExemplaire.emprunte
    db.add(emprunt)
    db.commit()
    db.refresh(emprunt)
    return emprunt
