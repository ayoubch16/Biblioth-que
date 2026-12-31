"""Tests unitaires : sécurité (mots de passe, jetons JWT) et règles de rôles.

Ces tests n'ont pas besoin de base de données : ce sont des fonctions pures.
Ils couvrent src/core/security.py et src/core/roles.py.
"""

import jwt
import pytest

from src.core import security
from src.core.config import settings
from src.core.roles import (
    ROLE_ADHERENT,
    ROLE_ADMIN,
    ROLE_SUPER_ADMIN,
    est_staff,
    peut_agir_sur,
    roles_consultables,
)
from src.core.security import (
    TYPE_ACCESS,
    TYPE_REFRESH,
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    hash_token,
    verify_password,
)


# --- Mots de passe -------------------------------------------------------------------------------
def test_hash_puis_verification_accepte_le_bon_mot_de_passe():
    # Un mot de passe haché doit être vérifié avec le même mot de passe.
    haché = hash_password("MotDePasse123")
    assert verify_password("MotDePasse123", haché) is True


def test_verification_refuse_un_mauvais_mot_de_passe():
    # Un mauvais mot de passe ne doit jamais être accepté.
    haché = hash_password("MotDePasse123")
    assert verify_password("autre-mot-de-passe", haché) is False


def test_le_hash_n_est_pas_le_mot_de_passe_en_clair():
    # Sécurité : le hash ne doit jamais contenir le mot de passe en clair.
    haché = hash_password("MotDePasse123")
    assert "MotDePasse123" not in haché


def test_deux_hash_du_meme_mot_de_passe_sont_differents():
    # bcrypt utilise un sel aléatoire : deux hash du même mot de passe diffèrent.
    assert hash_password("MotDePasse123") != hash_password("MotDePasse123")


# --- Jetons JWT ----------------------------------------------------------------------------------
def test_jeton_d_acces_renvoie_l_identifiant_de_l_utilisateur():
    # Un jeton d'accès valide doit permettre de retrouver l'identifiant de son propriétaire.
    jeton = create_access_token(42)
    assert decode_token(jeton, TYPE_ACCESS) == 42


def test_jeton_de_rafraichissement_refuse_comme_jeton_d_acces():
    # Un refresh token ne doit PAS servir à appeler l'API (type différent).
    jeton = create_refresh_token(42)
    with pytest.raises(jwt.InvalidTokenError):
        decode_token(jeton, TYPE_ACCESS)


def test_jeton_d_acces_refuse_comme_jeton_de_rafraichissement():
    # Et l'inverse : un access token ne doit pas servir à rafraîchir la session.
    jeton = create_access_token(42)
    with pytest.raises(jwt.InvalidTokenError):
        decode_token(jeton, TYPE_REFRESH)


def test_jeton_expire_est_refuse(monkeypatch):
    # Durée d'accès négative : le jeton est déjà expiré à sa création.
    monkeypatch.setattr(settings, "ACCESS_TOKEN_EXPIRE_MINUTES", -1)
    jeton = create_access_token(42)
    with pytest.raises(jwt.ExpiredSignatureError):
        decode_token(jeton, TYPE_ACCESS)


def test_jeton_signe_avec_une_autre_cle_est_refuse():
    # Un jeton forgé avec une autre clé secrète doit être rejeté.
    faux = jwt.encode(
        {"sub": "1", "type": TYPE_ACCESS}, "une-autre-cle-secrete-de-32-caracteres", algorithm="HS256"
    )
    with pytest.raises(jwt.InvalidSignatureError):
        decode_token(faux, TYPE_ACCESS)


def test_deux_jetons_de_rafraichissement_successifs_different():
    # Chaque jeton porte un identifiant aléatoire (jti) : deux jetons émis à la même seconde diffèrent.
    assert create_refresh_token(1) != create_refresh_token(1)


def test_hash_token_est_stable_et_de_64_caracteres():
    # Le hash SHA-256 stocké en base doit être déterministe et de longueur fixe (64 caractères hex).
    jeton = create_refresh_token(1)
    assert hash_token(jeton) == hash_token(jeton)
    assert len(hash_token(jeton)) == 64


# --- Rôles ---------------------------------------------------------------------------------------
@pytest.mark.parametrize(
    ("role_connecte", "attendu"),
    [
        # Le super administrateur voit les admins et les adhérents.
        (ROLE_SUPER_ADMIN, {ROLE_ADMIN, ROLE_ADHERENT}),
        # L'administrateur ne voit que les adhérents.
        (ROLE_ADMIN, {ROLE_ADHERENT}),
        # Un adhérent ne voit aucun compte d'administration.
        (ROLE_ADHERENT, set()),
    ],
)
def test_roles_consultables_selon_le_role_connecte(role_connecte, attendu):
    # Matrice de visibilité : chaque rôle ne voit que les comptes qui le concernent.
    assert roles_consultables(role_connecte) == frozenset(attendu)


@pytest.mark.parametrize(
    ("role", "attendu"),
    [(ROLE_SUPER_ADMIN, True), (ROLE_ADMIN, True), (ROLE_ADHERENT, False)],
)
def test_est_staff(role, attendu):
    # Le staff (admin et super admin) peut gérer la plateforme ; l'adhérent non.
    assert est_staff(role) is attendu


def test_proprietaire_peut_agir_sur_son_propre_enregistrement():
    # Un adhérent peut agir sur ses propres données.
    assert peut_agir_sur(ROLE_ADHERENT, id_connecte=7, id_proprietaire=7) is True


def test_adherent_ne_peut_pas_agir_sur_les_donnees_d_un_autre():
    # Un adhérent ne doit pas toucher aux données d'un autre adhérent.
    assert peut_agir_sur(ROLE_ADHERENT, id_connecte=7, id_proprietaire=8) is False


def test_staff_peut_agir_sur_les_donnees_de_tout_le_monde():
    # Le staff agit sur n'importe quel enregistrement, même s'il n'en est pas propriétaire.
    assert peut_agir_sur(ROLE_ADMIN, id_connecte=1, id_proprietaire=8) is True


def test_module_security_expose_bien_les_types_attendus():
    # Vérification de cohérence : les constantes de type utilisées dans les jetons sont stables.
    assert security.TYPE_ACCESS == "access"
    assert security.TYPE_REFRESH == "refresh"
