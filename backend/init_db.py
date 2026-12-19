"""Crée les tables et les données de démo.   Usage (dossier backend) :  python init_db.py"""
from sqlalchemy import func, select

import models  # noqa: F401  (enregistre les tables auprès de Base)
from database import Base, SessionLocal, engine
from seed import ensure_demo_login, seed_if_empty


def init_db() -> None:
    Base.metadata.create_all(engine)  # ne touche pas aux tables déjà existantes
    with SessionLocal() as db:
        created = seed_if_empty(db)
        ensure_demo_login(db)
        print("Données de démo créées." if created else "Base déjà remplie : rien à ajouter.")
        for model in (models.User, models.Book, models.BookRequest, models.Favorite):
            count = db.scalar(select(func.count()).select_from(model))
            print(f"  {model.__tablename__:<10} {count} ligne(s)")


if __name__ == "__main__":
    init_db()
