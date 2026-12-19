from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, Response
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

import schemas
from database import get_db
from errors import validation_error_handler
from init_db import init_db
from models import Book, BookRequest, Favorite, User
from security import (
    FAKE_HASH,
    create_token,
    get_current_user,
    get_optional_user,
    hash_password,
    verify_password,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Au démarrage : crée les tables si besoin, et les données de démo si la base est vide
    init_db()
    yield


app = FastAPI(title="Seconde Page - API", lifespan=lifespan)
app.add_exception_handler(RequestValidationError, validation_error_handler)

# Autorise le frontend Angular (http://localhost:4200) à appeler l'API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------- Fonctions utiles
def book_out(book: Book) -> dict:
    """Le livre SANS les coordonnées du vendeur (elles ne sortent que par la demande)."""
    return {
        "id": book.id,
        "title": book.title,
        "level": book.level,
        "condition": book.condition,
        "price": book.price,
        "description": book.description,
        "status": book.status,
        "seller_name": book.seller.name,
        "created_at": book.created_at,
    }


def contact_of(user: User) -> dict:
    return {"phone": user.phone, "facebook": user.facebook, "instagram": user.instagram}


def user_out(user: User) -> dict:
    return {"id": user.id, "name": user.name, "email": user.email, **contact_of(user)}


def find_book(db: Session, book_id: int) -> Book:
    book = db.scalar(select(Book).options(joinedload(Book.seller)).where(Book.id == book_id))
    if book is None:
        raise HTTPException(status_code=404, detail="Livre introuvable.")
    return book


def find_my_book(db: Session, book_id: int, user: User) -> Book:
    """Le livre, à condition qu'il appartienne à l'utilisateur connecté (sinon 403)."""
    book = find_book(db, book_id)
    if book.seller_id != user.id:
        raise HTTPException(status_code=403, detail="Ce livre ne vous appartient pas.")
    return book


# ---------------------------------------------------------------- Compte
@app.post("/auth/register", response_model=schemas.AuthOut, status_code=201)
def register(data: schemas.RegisterIn, db: Session = Depends(get_db)):
    email = data.email.lower()
    if db.scalar(select(User.id).where(User.email == email)):
        raise HTTPException(status_code=409, detail="Cet email est déjà utilisé.")
    user = User(
        name=data.name,
        email=email,
        password_hash=hash_password(data.password),
        phone=data.phone,
        facebook=data.facebook,
        instagram=data.instagram,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:  # deux inscriptions simultanées avec le même email
        db.rollback()
        raise HTTPException(status_code=409, detail="Cet email est déjà utilisé.")
    return {"token": create_token(user.id), "user": user_out(user)}


@app.post("/auth/login", response_model=schemas.AuthOut)
def login(data: schemas.LoginIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == data.email.strip().lower()))
    # Même travail et même message dans tous les cas : on ne révèle pas si l'email existe
    ok = verify_password(data.password, user.password_hash if user else FAKE_HASH)
    if user is None or not ok:
        raise HTTPException(status_code=401, detail="Email ou mot de passe incorrect.")
    return {"token": create_token(user.id), "user": user_out(user)}


@app.get("/me", response_model=schemas.UserOut)
def me(user: User = Depends(get_current_user)):
    return user_out(user)


# ---------------------------------------------------------------- Livres
@app.get("/books", response_model=list[schemas.BookOut])
def list_books(level: str = "", db: Session = Depends(get_db)):
    """Livres disponibles (du plus récent au plus ancien), avec filtre optionnel par niveau."""
    query = (
        select(Book)
        .options(joinedload(Book.seller))
        .where(Book.status == "disponible")
        .order_by(Book.created_at.desc(), Book.id.desc())
    )
    if level:
        query = query.where(Book.level == level)
    return [book_out(b) for b in db.scalars(query)]


@app.get("/books/{book_id}", response_model=schemas.BookDetailOut)
def get_book(book_id: int, db: Session = Depends(get_db), user: User | None = Depends(get_optional_user)):
    book = find_book(db, book_id)
    result = book_out(book)
    if user is not None:
        already_requested = db.scalar(
            select(BookRequest.id).where(BookRequest.book_id == book.id, BookRequest.buyer_id == user.id)
        ) is not None
        result.update(
            is_mine=book.seller_id == user.id,
            already_requested=already_requested,
            is_favorite=db.get(Favorite, (user.id, book.id)) is not None,
            # Les coordonnées ne sont données qu'à celui qui a déjà fait une demande
            contact=contact_of(book.seller) if already_requested else None,
        )
    return result


@app.post("/books", response_model=schemas.BookOut, status_code=201)
def add_book(data: schemas.BookIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    # Le vendeur est toujours l'utilisateur connecté (jamais envoyé par le frontend)
    book = Book(**data.model_dump(), seller_id=user.id)
    db.add(book)
    db.commit()
    return book_out(find_book(db, book.id))


@app.patch("/books/{book_id}", response_model=schemas.BookOut)
def update_book(
    book_id: int,
    data: schemas.BookPatch,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Le propriétaire modifie le prix, la description ou le statut (disponible / vendu)."""
    book = find_my_book(db, book_id, user)
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(book, field, value)
    db.commit()
    return book_out(book)


@app.delete("/books/{book_id}", status_code=204)
def delete_book(book_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    book = find_my_book(db, book_id, user)
    db.delete(book)  # les demandes et favoris liés sont supprimés par la base (cascade)
    db.commit()
    return Response(status_code=204)


# ---------------------------------------------------------------- Demandes
@app.post("/books/{book_id}/request", response_model=schemas.RequestOut)
def request_book(book_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Demander un livre : renvoie les coordonnées du vendeur."""
    book = find_book(db, book_id)
    if book.seller_id == user.id:
        raise HTTPException(status_code=403, detail="C'est votre propre annonce.")

    already = db.scalar(
        select(BookRequest.id).where(BookRequest.book_id == book.id, BookRequest.buyer_id == user.id)
    )
    if already is None:
        if book.status == "vendu":
            raise HTTPException(status_code=409, detail="Ce livre est déjà vendu.")
        db.add(BookRequest(book_id=book.id, buyer_id=user.id))
        try:
            db.commit()
        except IntegrityError:  # deux clics simultanés : la demande existe déjà, ce n'est pas grave
            db.rollback()
    return {"contact": contact_of(book.seller)}


# ---------------------------------------------------------------- Mon espace
@app.get("/me/books", response_model=list[schemas.MyBookOut])
def my_books(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Mes annonces (tous statuts) avec le nombre de demandes reçues."""
    rows = db.execute(
        select(Book, func.count(BookRequest.id))
        .options(joinedload(Book.seller))
        .outerjoin(BookRequest, BookRequest.book_id == Book.id)
        .where(Book.seller_id == user.id)
        .group_by(Book.id)
        .order_by(Book.created_at.desc(), Book.id.desc())
    ).all()
    return [{**book_out(book), "requests_count": count} for book, count in rows]


@app.get("/me/requests", response_model=list[schemas.MyRequestOut])
def my_requests(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    """Mes demandes : le livre et les coordonnées du vendeur."""
    requests = db.scalars(
        select(BookRequest)
        .options(joinedload(BookRequest.book).joinedload(Book.seller))
        .where(BookRequest.buyer_id == user.id)
        .order_by(BookRequest.created_at.desc(), BookRequest.id.desc())
    ).all()
    return [
        {
            "id": r.id,
            "created_at": r.created_at,
            "book": book_out(r.book),
            "contact": contact_of(r.book.seller),
        }
        for r in requests
    ]


# ---------------------------------------------------------------- Favoris
@app.get("/me/favorites", response_model=list[schemas.BookOut])
def my_favorites(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    books = db.scalars(
        select(Book)
        .join(Favorite, Favorite.book_id == Book.id)
        .options(joinedload(Book.seller))
        .where(Favorite.user_id == user.id)
        .order_by(Book.created_at.desc(), Book.id.desc())
    )
    return [book_out(b) for b in books]


@app.put("/books/{book_id}/favorite", status_code=204)
def add_favorite(book_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    find_book(db, book_id)
    if db.get(Favorite, (user.id, book_id)) is None:  # déjà présent : rien à faire
        db.add(Favorite(user_id=user.id, book_id=book_id))
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
    return Response(status_code=204)


@app.delete("/books/{book_id}/favorite", status_code=204)
def remove_favorite(book_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    favorite = db.get(Favorite, (user.id, book_id))
    if favorite is not None:
        db.delete(favorite)
        db.commit()
    return Response(status_code=204)
