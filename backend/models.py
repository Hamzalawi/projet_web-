"""Les 4 tables de la base : users, books, requests, favorites."""
from datetime import datetime

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base

# Valeurs autorisées (les mêmes que dans le frontend)
LEVELS = ("Primaire", "Collège", "Lycée", "Université")
CONDITIONS = ("Comme neuf", "Bon état", "Acceptable")
STATUSES = ("disponible", "vendu")


def _in_list(column: str, values: tuple[str, ...]) -> str:
    """Texte SQL du type : niveau IN ('a', 'b')."""
    return f"{column} IN ({', '.join(repr(v) for v in values)})"


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        # Au moins un moyen de contact (téléphone, Facebook ou Instagram)
        CheckConstraint(
            "coalesce(phone, '') <> '' OR coalesce(facebook, '') <> '' OR coalesce(instagram, '') <> ''",
            name="ck_users_au_moins_un_contact",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(60))
    email: Mapped[str] = mapped_column(String(254), unique=True)  # enregistré en minuscules
    password_hash: Mapped[str] = mapped_column(String(255))
    phone: Mapped[str | None] = mapped_column(String(30))
    facebook: Mapped[str | None] = mapped_column(String(200))
    instagram: Mapped[str | None] = mapped_column(String(200))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    books: Mapped[list["Book"]] = relationship(back_populates="seller", passive_deletes=True)


class Book(Base):
    __tablename__ = "books"
    __table_args__ = (
        CheckConstraint("price >= 0", name="ck_books_prix_positif"),
        CheckConstraint(_in_list("level", LEVELS), name="ck_books_niveau"),
        CheckConstraint(_in_list("condition", CONDITIONS), name="ck_books_etat"),
        CheckConstraint(_in_list("status", STATUSES), name="ck_books_statut"),
        Index("ix_books_level_status", "level", "status"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(120))
    level: Mapped[str] = mapped_column(String(20))
    condition: Mapped[str] = mapped_column(String(20))
    price: Mapped[int] = mapped_column(Integer)  # en dinars (DT)
    description: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(20), default="disponible", server_default="disponible")
    seller_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="RESTRICT"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    seller: Mapped["User"] = relationship(back_populates="books")


class BookRequest(Base):
    """Une demande : un acheteur demande un livre (donc obtient le contact du vendeur)."""

    __tablename__ = "requests"
    __table_args__ = (
        # Une seule demande par personne et par livre
        UniqueConstraint("book_id", "buyer_id", name="uq_requests_livre_acheteur"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    book_id: Mapped[int] = mapped_column(ForeignKey("books.id", ondelete="CASCADE"))
    buyer_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    book: Mapped["Book"] = relationship()


class Favorite(Base):
    """Un souhait : un utilisateur met un livre de côté."""

    __tablename__ = "favorites"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    book_id: Mapped[int] = mapped_column(ForeignKey("books.id", ondelete="CASCADE"), primary_key=True)
