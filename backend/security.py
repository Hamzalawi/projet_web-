"""Sécurité : mots de passe hachés (bcrypt) et jetons de connexion (JWT)."""
import os
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from database import get_db
from models import User

SECRET_KEY = os.environ.get("SECRET_KEY")
if not SECRET_KEY or len(SECRET_KEY) < 32:
    raise RuntimeError(
        "SECRET_KEY est absente ou trop courte (32 caractères minimum). Ajoutez-la dans le fichier .env :\n"
        '  python -c "import secrets; print(secrets.token_hex(32))"'
    )
TOKEN_EXPIRE_HOURS = int(os.environ.get("TOKEN_EXPIRE_HOURS", "24"))
ALGORITHM = "HS256"


# ---------- Mots de passe ----------
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
    except ValueError:  # hachage invalide (ex. marqueur de l'ancien compte de démo)
        return False


# Sert à faire le même travail quand l'email n'existe pas (le temps de réponse ne révèle rien)
FAKE_HASH = hash_password("mot-de-passe-factice")


# ---------- Jetons ----------
def create_token(user_id: int) -> str:
    expire = datetime.now(timezone.utc) + timedelta(hours=TOKEN_EXPIRE_HOURS)
    return jwt.encode({"sub": str(user_id), "exp": expire}, SECRET_KEY, algorithm=ALGORITHM)


def read_token(token: str) -> int | None:
    """Renvoie l'id de l'utilisateur, ou None si le jeton est invalide ou expiré."""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return int(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        return None


# ---------- Utilisateur courant ----------
bearer = HTTPBearer(auto_error=False)  # on gère nous-mêmes l'erreur pour avoir un message en français


def get_optional_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> User | None:
    """L'utilisateur connecté, ou None (visiteur). Ne bloque jamais."""
    if credentials is None:
        return None
    user_id = read_token(credentials.credentials)
    return db.get(User, user_id) if user_id else None


def get_current_user(user: User | None = Depends(get_optional_user)) -> User:
    """L'utilisateur connecté, sinon erreur 401. Protège les routes réservées."""
    if user is None:
        raise HTTPException(status_code=401, detail="Connexion requise ou session expirée.")
    return user
