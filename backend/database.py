"""Connexion à PostgreSQL (SQLAlchemy)."""
import os

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

# Lit le fichier .env (s'il existe) : DATABASE_URL, SECRET_KEY...
load_dotenv()

DATABASE_URL = os.environ.get("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError(
        "DATABASE_URL est absente. Copiez .env.example en .env (dossier backend) "
        "et vérifiez que PostgreSQL est lancé."
    )

# pool_pre_ping : vérifie que la connexion est toujours valide avant de l'utiliser
engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)


class Base(DeclarativeBase):
    """Classe de base de toutes les tables."""


def get_db():
    """Une session par requête, fermée automatiquement à la fin."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
