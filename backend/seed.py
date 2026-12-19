"""Données de démonstration : ajoutées une seule fois, seulement si la base est vide."""
from sqlalchemy import select
from sqlalchemy.orm import Session

from models import Book, User
from security import hash_password

# Compte de démonstration (le vendeur des 4 livres de départ) :
#   email : sami@demo.local     mot de passe : demo1234
DEMO_EMAIL = "sami@demo.local"
DEMO_PASSWORD = "demo1234"


def seed_if_empty(db: Session) -> bool:
    """Renvoie True si les données de démo ont été créées."""
    if db.scalar(select(User.id).limit(1)) is not None:
        return False

    seller = User(
        name="Sami",
        email=DEMO_EMAIL,
        password_hash=hash_password(DEMO_PASSWORD),
        phone="+216 20 000 001",
        instagram="instagram.com/sami",
    )
    db.add(seller)
    db.flush()  # obtient l'id du vendeur

    db.add_all(
        [
            Book(title="Mathématiques 3e année secondaire", level="Lycée", price=15, condition="Bon état", seller_id=seller.id),
            Book(title="Français 7e année de base", level="Collège", price=8, condition="Comme neuf", seller_id=seller.id),
            Book(title="Anatomie humaine", level="Université", price=40, condition="Acceptable", seller_id=seller.id),
            Book(title="Lecture 4e année primaire", level="Primaire", price=5, condition="Bon état", seller_id=seller.id),
        ]
    )
    db.commit()
    return True


def ensure_demo_login(db: Session) -> None:
    """Donne un vrai mot de passe au compte de démo s'il vient de la partie A (hachage factice)."""
    demo = db.scalar(select(User).where(User.email == DEMO_EMAIL))
    if demo is not None and demo.password_hash.startswith("!"):
        demo.password_hash = hash_password(DEMO_PASSWORD)
        db.commit()
