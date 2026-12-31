"""Tests unitaires : entité Utilisateur (services/utilisateur.py).

Couvre : inscription, comptes temporaires, changement de mot de passe, recherche paginée,
visibilité selon le rôle, modification par un administrateur, suppression avec historique.
La base est une SQLite en mémoire (fixture `db` de conftest.py).
"""

import pytest
from pydantic import ValidationError

from src.schemas.utilisateur import (
    CompteTemporaireCreate,
    PasswordChange,
    UtilisateurAdminUpdate,
    UtilisateurCreate,
)
from src.services.utilisateur import (
    EmailDejaUtilise,
    FiltresUtilisateurs,
    ModificationInterdite,
    MotDePasseActuelIncorrect,
    UtilisateurAvecHistorique,
    authentifier,
    changer_mot_de_passe,
    creer_compte_temporaire,
    creer_super_admin_initial,
    inscrire_adherent,
    modifier_utilisateur_admin,
    obtenir_utilisateur,
    rechercher_utilisateurs,
    supprimer_utilisateur,
)
from src.models import Utilisateur
from src.models.enums import Role
from tests.fabriques import (
    MOT_DE_PASSE_TEST,
    creer_emprunt,
    creer_exemplaire,
    creer_livre,
    creer_utilisateur,
)

ROLES_ADHERENT = frozenset({"adherent"})
ROLES_STAFF = frozenset({"admin", "super_admin"})


# --- Inscription ---------------------------------------------------------------------------------
def test_inscription_cree_un_adherent_sans_changement_de_mot_de_passe_force(db):
    # Une inscription libre crée un adhérent qui a choisi son mot de passe : pas de changement forcé.
    donnees = UtilisateurCreate(
        nom_fr="Alaoui",
        prenom_fr="Sara",
        email="  Sara.Alaoui@Test.MA  ",
        mot_de_passe="MotDePasse123",
    )
    utilisateur = inscrire_adherent(db, donnees)

    assert utilisateur.id_utilisateur is not None
    assert utilisateur.role == Role.adherent
    assert utilisateur.doit_changer_mot_de_passe is False
    # L'email est nettoyé : espaces retirés et mis en minuscules.
    assert utilisateur.email == "sara.alaoui@test.ma"
    # Le mot de passe est stocké haché, jamais en clair.
    assert utilisateur.mot_de_passe_hash != "MotDePasse123"


def test_inscription_refuse_un_email_deja_utilise_meme_en_majuscules(db):
    # L'unicité de l'email ignore la casse : "A@x.ma" et "a@x.ma" sont le même compte.
    creer_utilisateur(db, email="deja@test.ma")
    donnees = UtilisateurCreate(
        nom_fr="Autre", prenom_fr="Personne", email="DEJA@test.ma", mot_de_passe="MotDePasse123"
    )
    with pytest.raises(EmailDejaUtilise):
        inscrire_adherent(db, donnees)


def test_inscription_refuse_un_mot_de_passe_trop_court():
    # Règle de sécurité : au moins 8 caractères. Validé par le schéma avant d'atteindre le service.
    with pytest.raises(ValidationError):
        UtilisateurCreate(nom_fr="A", prenom_fr="B", email="a@test.ma", mot_de_passe="court")


def test_inscription_refuse_un_mot_de_passe_de_plus_de_72_octets():
    # bcrypt ne lit que 72 octets : au lieu de tronquer silencieusement, le schéma refuse.
    with pytest.raises(ValidationError):
        UtilisateurCreate(nom_fr="A", prenom_fr="B", email="a@test.ma", mot_de_passe="x" * 73)


# --- Comptes temporaires (créés par un administrateur) ------------------------------------------
def test_compte_temporaire_oblige_a_changer_le_mot_de_passe(db):
    # Un compte créé par l'admin doit changer son mot de passe à la première connexion.
    donnees = CompteTemporaireCreate(nom_fr="Bennani", prenom_fr="Youssef", email="y@test.ma")
    utilisateur, temporaire = creer_compte_temporaire(db, donnees, Role.adherent)

    assert utilisateur.doit_changer_mot_de_passe is True
    # Le mot de passe temporaire généré tient dans la limite de 72 octets de bcrypt.
    assert 16 <= len(temporaire) <= 72


def test_compte_temporaire_peut_se_connecter_avec_son_mot_de_passe_temporaire(db):
    # Le mot de passe temporaire renvoyé doit bien permettre la connexion.
    donnees = CompteTemporaireCreate(nom_fr="Bennani", prenom_fr="Youssef", email="y2@test.ma")
    _, temporaire = creer_compte_temporaire(db, donnees, Role.adherent)

    connecte = authentifier(db, "y2@test.ma", temporaire, ROLES_ADHERENT)
    assert connecte.email == "y2@test.ma"


def test_super_admin_initial_n_est_cree_qu_une_seule_fois(db):
    # Au démarrage, le super admin est créé seulement s'il n'existe pas encore.
    premier = creer_super_admin_initial(db, email="root@test.ma", nom="Root", prenom="Admin")
    assert premier is not None
    assert premier[0].role == Role.super_admin
    assert premier[0].doit_changer_mot_de_passe is True

    # Deuxième appel : un super admin existe déjà, donc rien n'est créé.
    assert creer_super_admin_initial(db, email="autre@test.ma", nom="Autre", prenom="Admin") is None


# --- Changement de mot de passe ------------------------------------------------------------------
def test_changement_de_mot_de_passe_leve_le_drapeau_de_premiere_connexion(db):
    # Après un changement réussi, le compte ne doit plus être bloqué.
    utilisateur = creer_utilisateur(db, doit_changer_mot_de_passe=True)
    donnees = PasswordChange(current_password=MOT_DE_PASSE_TEST, new_password="NouveauMotDePasse1")

    mis_a_jour = changer_mot_de_passe(db, utilisateur, donnees)

    assert mis_a_jour.doit_changer_mot_de_passe is False
    # Le nouveau mot de passe fonctionne pour se connecter.
    assert authentifier(db, utilisateur.email, "NouveauMotDePasse1", ROLES_ADHERENT).id_utilisateur == utilisateur.id_utilisateur


def test_changement_de_mot_de_passe_refuse_si_l_ancien_est_faux(db):
    # Sécurité : il faut connaître le mot de passe actuel pour le changer.
    utilisateur = creer_utilisateur(db)
    donnees = PasswordChange(current_password="mauvais-mot-de-passe", new_password="NouveauMotDePasse1")
    with pytest.raises(MotDePasseActuelIncorrect):
        changer_mot_de_passe(db, utilisateur, donnees)


# --- Recherche, pagination et visibilité ---------------------------------------------------------
def test_recherche_pagine_et_renvoie_le_total(db):
    # 3 adhérents, une page de taille 2 : on reçoit 2 éléments mais le total est 3.
    for _ in range(3):
        creer_utilisateur(db)

    items, total = rechercher_utilisateurs(db, ROLES_ADHERENT, FiltresUtilisateurs(), page=1, taille=2)
    assert total == 3
    assert len(items) == 2

    deuxieme_page, _ = rechercher_utilisateurs(db, ROLES_ADHERENT, FiltresUtilisateurs(), page=2, taille=2)
    assert len(deuxieme_page) == 1


def test_recherche_ne_renvoie_pas_les_roles_non_consultables(db):
    # Un admin ne doit pas voir les autres admins : seuls les adhérents sont renvoyés.
    creer_utilisateur(db, role=Role.adherent)
    creer_utilisateur(db, role=Role.admin)

    items, total = rechercher_utilisateurs(db, ROLES_ADHERENT, FiltresUtilisateurs(), page=1, taille=10)
    assert total == 1
    assert all(u.role == Role.adherent for u in items)


def test_filtre_par_role_ne_peut_pas_elargir_la_visibilite(db):
    # Même en demandant le rôle "admin", un admin ne voit rien : le filtre est intersecté
    # avec les rôles visibles, il ne peut pas les élargir.
    creer_utilisateur(db, role=Role.admin)
    items, total = rechercher_utilisateurs(
        db, ROLES_ADHERENT, FiltresUtilisateurs(role="admin"), page=1, taille=10
    )
    assert (items, total) == ([], 0)


def test_filtre_par_nom_ignore_la_casse(db):
    # La recherche par nom est insensible à la casse.
    utilisateur = creer_utilisateur(db)
    utilisateur.nom_fr = "Chraibi"
    db.commit()

    items, _ = rechercher_utilisateurs(db, ROLES_ADHERENT, FiltresUtilisateurs(nom="chrai"), page=1, taille=10)
    assert [u.id_utilisateur for u in items] == [utilisateur.id_utilisateur]


def test_obtenir_utilisateur_renvoie_none_hors_visibilite(db):
    # Un compte hors des rôles visibles est traité comme inexistant (404, pas 403).
    admin = creer_utilisateur(db, role=Role.admin)
    assert obtenir_utilisateur(db, admin.id_utilisateur, ROLES_ADHERENT) is None
    assert obtenir_utilisateur(db, admin.id_utilisateur, ROLES_STAFF) is not None


# --- Modification par un administrateur ----------------------------------------------------------
def test_admin_ne_peut_pas_modifier_son_propre_role(db):
    # Un utilisateur ne peut pas changer son propre rôle ou statut (évite l'auto-élévation).
    acteur = creer_utilisateur(db, role=Role.super_admin)
    with pytest.raises(ModificationInterdite):
        modifier_utilisateur_admin(db, acteur, UtilisateurAdminUpdate(role="admin"), acteur)


def test_seul_le_super_admin_peut_changer_un_role(db):
    # Un simple admin ne peut pas promouvoir ou rétrograder un compte.
    acteur = creer_utilisateur(db, role=Role.admin)
    cible = creer_utilisateur(db, role=Role.adherent)
    with pytest.raises(ModificationInterdite, match="Seul le super administrateur"):
        modifier_utilisateur_admin(db, cible, UtilisateurAdminUpdate(role="admin"), acteur)


def test_le_role_super_admin_ne_peut_pas_etre_attribue(db):
    # Il n'existe qu'un super admin, créé au démarrage : on ne peut pas en attribuer un nouveau.
    acteur = creer_utilisateur(db, role=Role.super_admin)
    cible = creer_utilisateur(db, role=Role.adherent)
    with pytest.raises(ModificationInterdite, match="ne peut pas être attribué"):
        modifier_utilisateur_admin(db, cible, UtilisateurAdminUpdate(role="super_admin"), acteur)


def test_admin_peut_desactiver_un_adherent(db):
    # Cas nominal : un admin désactive un adhérent. Le compte reste en base mais ne peut plus se connecter.
    acteur = creer_utilisateur(db, role=Role.admin)
    cible = creer_utilisateur(db, role=Role.adherent)
    modifie = modifier_utilisateur_admin(db, cible, UtilisateurAdminUpdate(actif=False), acteur)
    assert modifie.actif is False


# --- Suppression ---------------------------------------------------------------------------------
def test_supprimer_un_compte_sans_historique(db):
    # Un compte sans prêt, réservation, panier ni commande peut être supprimé.
    cible = creer_utilisateur(db)
    id_cible = cible.id_utilisateur
    assert supprimer_utilisateur(db, id_cible, ROLES_ADHERENT) is True
    assert db.get(Utilisateur, id_cible) is None


def test_supprimer_un_compte_inconnu_renvoie_false(db):
    # Un identifiant inconnu n'est pas une erreur : la fonction renvoie False.
    assert supprimer_utilisateur(db, 999_999, ROLES_ADHERENT) is False


def test_supprimer_un_compte_avec_un_emprunt_est_refuse(db):
    # Garder l'historique des prêts : un compte ayant emprunté ne peut pas être supprimé.
    adherent = creer_utilisateur(db)
    exemplaire = creer_exemplaire(db, creer_livre(db))
    creer_emprunt(db, adherent, exemplaire)

    with pytest.raises(UtilisateurAvecHistorique):
        supprimer_utilisateur(db, adherent.id_utilisateur, ROLES_ADHERENT)
