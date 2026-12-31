"""Tests unitaires : authentification (connexion et jetons de rafraîchissement).

Partie 1 : cas de test de la CONNEXION, rédigés comme dans l'activité 2 des diapos
(action réalisée / données utilisées / résultat attendu / statut).
Partie 2 : rotation et révocation des jetons de rafraîchissement (services/authentification.py).

| # | Action                               | Données                          | Résultat attendu                  |
|---|--------------------------------------|----------------------------------|-----------------------------------|
| 1 | Connexion adhérent valide            | bon email + bon mot de passe     | compte renvoyé                    |
| 2 | Connexion avec mauvais mot de passe  | bon email + mauvais mot de passe | IdentifiantsInvalides             |
| 3 | Connexion avec email inconnu         | email absent + mot de passe      | IdentifiantsInvalides (même msg)  |
| 4 | Connexion compte désactivé           | bon email + bon mot de passe     | CompteDesactive                   |
| 5 | Adhérent qui essaie la connexion admin | adhérent + bon mot de passe   | RoleNonAutorise                   |
| 6 | Connexion avec email en majuscules   | email en MAJUSCULES              | compte renvoyé (casse ignorée)    |
| 7 | Rafraîchir avec un jeton valide      | refresh token émis               | nouvelle paire, ancien jeton HS   |
| 8 | Réutiliser un jeton déjà tourné      | ancien refresh token             | JetonInvalide + toutes sessions révoquées |
"""

import pytest

from src.core.security import create_refresh_token
from src.models import JetonRafraichissement, Utilisateur
from src.models.enums import Role
from src.services.authentification import JetonInvalide, emettre_paire, rafraichir, revoquer
from src.services.utilisateur import (
    CompteDesactive,
    IdentifiantsInvalides,
    RoleNonAutorise,
    authentifier,
)
from tests.fabriques import MOT_DE_PASSE_TEST, creer_utilisateur

ROLES_ADHERENT = frozenset({"adherent"})
ROLES_ADMIN = frozenset({"admin", "super_admin"})


# --- Partie 1 : cas de connexion ------------------------------------------------------------------
def test_cas_1_connexion_valide_renvoie_le_compte(db):
    # Action : se connecter avec de bons identifiants. Attendu : le compte est renvoyé.
    adherent = creer_utilisateur(db, email="ok@test.ma")
    connecte = authentifier(db, "ok@test.ma", MOT_DE_PASSE_TEST, ROLES_ADHERENT)
    assert connecte.id_utilisateur == adherent.id_utilisateur


def test_cas_2_mauvais_mot_de_passe_est_refuse(db):
    # Action : bon email, mauvais mot de passe. Attendu : IdentifiantsInvalides.
    creer_utilisateur(db, email="mdp@test.ma")
    with pytest.raises(IdentifiantsInvalides):
        authentifier(db, "mdp@test.ma", "mauvais-mot-de-passe", ROLES_ADHERENT)


def test_cas_3_email_inconnu_donne_la_meme_erreur_que_mauvais_mot_de_passe(db):
    # Action : email qui n'existe pas. Attendu : la MÊME exception que le cas 2, pour ne pas
    # révéler quels emails sont inscrits (énumération de comptes).
    with pytest.raises(IdentifiantsInvalides):
        authentifier(db, "inconnu@test.ma", MOT_DE_PASSE_TEST, ROLES_ADHERENT)


def test_cas_4_compte_desactive_ne_peut_pas_se_connecter(db):
    # Action : bons identifiants mais compte désactivé. Attendu : CompteDesactive.
    creer_utilisateur(db, email="off@test.ma", actif=False)
    with pytest.raises(CompteDesactive):
        authentifier(db, "off@test.ma", MOT_DE_PASSE_TEST, ROLES_ADHERENT)


def test_cas_5_adherent_ne_peut_pas_se_connecter_comme_admin(db):
    # Action : un adhérent utilise la route de connexion admin. Attendu : RoleNonAutorise.
    creer_utilisateur(db, email="pasadmin@test.ma", role=Role.adherent)
    with pytest.raises(RoleNonAutorise):
        authentifier(db, "pasadmin@test.ma", MOT_DE_PASSE_TEST, ROLES_ADMIN)


def test_cas_6_email_en_majuscules_est_accepte(db):
    # Action : email saisi en majuscules. Attendu : le compte est trouvé (casse ignorée).
    creer_utilisateur(db, email="casse@test.ma")
    connecte = authentifier(db, "CASSE@TEST.MA", MOT_DE_PASSE_TEST, ROLES_ADHERENT)
    assert connecte.email == "casse@test.ma"


def test_ordre_des_verifications_mot_de_passe_avant_role(db):
    # Sécurité : le rôle n'est révélé qu'à quelqu'un qui connaît déjà le mot de passe.
    # Avec un mauvais mot de passe, on reçoit IdentifiantsInvalides, jamais RoleNonAutorise.
    creer_utilisateur(db, email="ordre@test.ma", role=Role.adherent)
    with pytest.raises(IdentifiantsInvalides):
        authentifier(db, "ordre@test.ma", "mauvais", ROLES_ADMIN)


# --- Partie 2 : jetons de rafraîchissement --------------------------------------------------------
def test_emettre_paire_enregistre_seulement_le_hash_du_refresh_token(db):
    # Sécurité : la base ne doit contenir que le hash SHA-256, jamais le jeton lui-même.
    utilisateur = creer_utilisateur(db)
    _, refresh = emettre_paire(db, utilisateur)

    enregistre = db.query(JetonRafraichissement).one()
    assert enregistre.token_hash != refresh
    assert len(enregistre.token_hash) == 64


def test_cas_7_rafraichir_avec_un_jeton_valide_tourne_la_paire(db):
    # Action : rafraîchir la session. Attendu : nouvelle paire, et l'ancien jeton est révoqué.
    utilisateur = creer_utilisateur(db)
    _, ancien_refresh = emettre_paire(db, utilisateur)

    _, nouvel_access, nouveau_refresh = rafraichir(db, ancien_refresh)

    assert nouveau_refresh != ancien_refresh
    assert nouvel_access
    # L'ancien jeton ne doit plus fonctionner une seconde fois.
    with pytest.raises(JetonInvalide):
        rafraichir(db, ancien_refresh)


def test_cas_8_reutiliser_un_jeton_tourne_revoque_toutes_les_sessions(db):
    # Action : rejouer un ancien refresh token (signe de vol). Attendu : refus, ET le nouveau
    # jeton légitime est aussi révoqué (toutes les sessions de l'utilisateur sont coupées).
    utilisateur = creer_utilisateur(db)
    _, ancien = emettre_paire(db, utilisateur)
    _, _, nouveau = rafraichir(db, ancien)

    with pytest.raises(JetonInvalide):
        rafraichir(db, ancien)  # rejeu détecté

    with pytest.raises(JetonInvalide):
        rafraichir(db, nouveau)  # la session légitime est tuée aussi


def test_rafraichir_refuse_un_jeton_inconnu(db):
    # Un jeton correctement signé mais absent de la base est refusé.
    creer_utilisateur(db)
    jeton_inconnu = create_refresh_token(1)
    with pytest.raises(JetonInvalide):
        rafraichir(db, jeton_inconnu)


def test_rafraichir_refuse_si_le_compte_est_desactive(db):
    # Un compte désactivé ne doit plus pouvoir renouveler sa session.
    utilisateur = creer_utilisateur(db)
    _, refresh = emettre_paire(db, utilisateur)
    utilisateur.actif = False
    db.commit()
    with pytest.raises(JetonInvalide):
        rafraichir(db, refresh)


def test_revoquer_un_jeton_empeche_son_usage(db):
    # Déconnexion : après revoquer(), le refresh token ne sert plus.
    utilisateur = creer_utilisateur(db)
    _, refresh = emettre_paire(db, utilisateur)
    revoquer(db, refresh)
    with pytest.raises(JetonInvalide):
        rafraichir(db, refresh)


def test_revoquer_un_jeton_inconnu_ne_leve_pas_d_erreur(db):
    # Déconnexion idempotente : un jeton inconnu est simplement ignoré.
    revoquer(db, create_refresh_token(1))  # ne doit rien lever


def test_supprimer_un_utilisateur_supprime_ses_jetons(db):
    # Cascade : la suppression d'un compte supprime aussi ses jetons de rafraîchissement.
    utilisateur = creer_utilisateur(db)
    emettre_paire(db, utilisateur)
    db.delete(db.get(Utilisateur, utilisateur.id_utilisateur))
    db.commit()
    assert db.query(JetonRafraichissement).count() == 0
