"""Formats des données reçues et renvoyées par l'API (validation)."""
from datetime import datetime
from typing import Annotated, Literal, Optional

from pydantic import BaseModel, EmailStr, Field, StringConstraints, field_validator, model_validator

Level = Literal["Primaire", "Collège", "Lycée", "Université"]
Condition = Literal["Comme neuf", "Bon état", "Acceptable"]
Status = Literal["disponible", "vendu"]


# ---------- Données reçues ----------
class RegisterIn(BaseModel):
    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=2, max_length=60)]
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    phone: Optional[str] = Field(default=None, max_length=30)
    facebook: Optional[str] = Field(default=None, max_length=200)
    instagram: Optional[str] = Field(default=None, max_length=200)

    @field_validator("phone", "facebook", "instagram", mode="before")
    @classmethod
    def clean_contact(cls, value):
        """Retire les espaces ; un champ vide devient « non renseigné »."""
        if isinstance(value, str):
            return value.strip() or None
        return value

    @field_validator("password")
    @classmethod
    def password_size(cls, value: str) -> str:
        if len(value.encode("utf-8")) > 72:  # limite de bcrypt
            raise ValueError("Mot de passe trop long (72 octets maximum).")
        return value

    @model_validator(mode="after")
    def at_least_one_contact(self):
        if not (self.phone or self.facebook or self.instagram):
            raise ValueError("Indiquez au moins un moyen de contact (téléphone, Facebook ou Instagram).")
        return self


class LoginIn(BaseModel):
    email: str = Field(max_length=254)
    password: str = Field(max_length=200)


class BookIn(BaseModel):
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=120)]
    level: Level
    condition: Condition
    price: int = Field(ge=0, le=1000)
    description: Optional[str] = Field(default=None, max_length=1000)


class BookPatch(BaseModel):
    price: Optional[int] = Field(default=None, ge=0, le=1000)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Status] = None

    @model_validator(mode="after")
    def at_least_one_change(self):
        if self.price is None and self.description is None and self.status is None:
            raise ValueError("Indiquez au moins une modification (prix, description ou statut).")
        return self


# ---------- Données renvoyées ----------
class ContactOut(BaseModel):
    phone: Optional[str] = None
    facebook: Optional[str] = None
    instagram: Optional[str] = None


class UserOut(ContactOut):
    id: int
    name: str
    email: str


class AuthOut(BaseModel):
    token: str
    user: UserOut


class BookOut(BaseModel):
    """Un livre tel que le voit tout le monde : jamais de coordonnées."""

    id: int
    title: str
    level: str
    condition: str
    price: int
    description: Optional[str] = None
    status: str
    seller_name: str
    created_at: datetime


class BookDetailOut(BookOut):
    # Renseignés seulement pour un utilisateur connecté
    is_mine: bool = False
    already_requested: bool = False
    is_favorite: bool = False
    contact: Optional[ContactOut] = None  # présent seulement si already_requested


class MyBookOut(BookOut):
    requests_count: int


class MyRequestOut(BaseModel):
    id: int
    created_at: datetime
    book: BookOut
    contact: ContactOut


class RequestOut(BaseModel):
    contact: ContactOut
