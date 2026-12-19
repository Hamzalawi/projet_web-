"""Tests sur une base PostgreSQL SÉPARÉE (seconde_page_test) : la vraie base n'est jamais touchée.

Créez-la une fois :   createdb -U seconde_page seconde_page_test
(avec Docker :  docker compose exec db createdb -U seconde_page seconde_page_test)
"""
import os
import sys

import pytest
from dotenv import load_dotenv

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
load_dotenv()
base_url = os.environ["DATABASE_URL"]
# Même serveur, autre base (le nom de la base est la fin de l'adresse)
os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL", base_url.rsplit("/", 1)[0] + "/seconde_page_test")

from fastapi.testclient import TestClient  # noqa: E402

from database import Base, engine  # noqa: E402
from main import app  # noqa: E402


@pytest.fixture(scope="session")
def client():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with TestClient(app) as c:  # le démarrage crée les données de démo
        yield c
