"""Configuration commune à tous les tests (fichier lu automatiquement par pytest).

Rôle de ce fichier :
1. Fixer des variables d'environnement factices AVANT l'import de l'application, pour que les tests
   ne dépendent ni de backend/.env.dev, ni d'un vrai serveur MySQL.
2. Fournir une base de données SQLite en mémoire, neuve pour chaque test (fixtures `engine` et `db`).
"""

import os

# --- 1. Environnement de test -------------------------------------------------------------------
# `src.core.config` valide ces clés à l'import. Les variables du process priment sur le fichier .env,
# donc ces valeurs sont utilisées même si backend/.env.dev existe sur la machine.
os.environ.update(
    {
        "MYSQL_HOST": "localhost",
        "MYSQL_PORT": "3306",
        "MYSQL_USER": "test",
        "MYSQL_DATABASE": "test",
        # 32 caractères minimum : HS256 recommande une clé d'au moins 256 bits (sinon avertissement).
        "SECRET_KEY": "cle-de-test-uniquement-32-caracteres-min",
        "ACCESS_TOKEN_EXPIRE_MINUTES": "15",
        "REFRESH_TOKEN_EXPIRE_DAYS": "7",
        "SEED_MOCK_CATALOGUE": "false",
        "MIGRATIONS_AU_DEMARRAGE": "false",
    }
)

# Les imports ci-dessous doivent venir APRÈS la configuration ci-dessus.
import pytest  # noqa: E402
from sqlalchemy import create_engine, event  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

import src.models  # noqa: E402,F401  # importe tous les modèles pour qu'ils soient enregistrés dans Base
from src.db import Base  # noqa: E402


# --- 2. Accélération des tests de mot de passe ---------------------------------------------------
@pytest.fixture(autouse=True)
def _bcrypt_rapide(monkeypatch):
    """bcrypt à coût 12 (défaut) prend ~0,25 s par hash. Pour les tests on passe à 4 tours :
    le comportement (sel, vérification) reste identique, seul le temps de calcul baisse."""
    import bcrypt

    gensalt_original = bcrypt.gensalt
    monkeypatch.setattr(bcrypt, "gensalt", lambda rounds=4, prefix=b"2b": gensalt_original(4, prefix))


# --- 3. Base de données de test -----------------------------------------------------------------
@pytest.fixture
def engine():
    """Crée une base SQLite en mémoire avec toutes les tables, puis la détruit après le test."""
    moteur = create_engine(
        "sqlite:///:memory:",
        # StaticPool : une seule connexion partagée, sinon chaque connexion aurait sa propre base vide.
        poolclass=StaticPool,
        connect_args={"check_same_thread": False},
    )

    # SQLite n'applique pas les clés étrangères par défaut. On l'active pour reproduire MySQL
    # (suppressions en cascade, contraintes d'intégrité).
    @event.listens_for(moteur, "connect")
    def _activer_cles_etrangeres(connexion_dbapi, _enregistrement):
        curseur = connexion_dbapi.cursor()
        curseur.execute("PRAGMA foreign_keys=ON")
        curseur.close()

    Base.metadata.create_all(moteur)
    yield moteur
    Base.metadata.drop_all(moteur)
    moteur.dispose()


@pytest.fixture
def db(engine):
    """Session SQLAlchemy sur la base de test, configurée comme dans src/db/__init__.py."""
    session = Session(bind=engine, autoflush=False, expire_on_commit=False)
    yield session
    session.close()
