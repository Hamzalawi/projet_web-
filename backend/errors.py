"""Transforme les erreurs de validation (422) en un message français lisible dans « detail »."""
from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

LABELS = {
    "name": "Nom", "email": "Email", "password": "Mot de passe", "phone": "Téléphone",
    "facebook": "Facebook", "instagram": "Instagram", "title": "Titre", "level": "Niveau",
    "condition": "État", "price": "Prix", "description": "Description", "status": "Statut",
}


def message_for(error: dict) -> str:
    kind, ctx = error["type"], error.get("ctx", {})
    field = error["loc"][-1] if len(error["loc"]) > 1 else None
    label = LABELS.get(field, str(field))

    if kind == "value_error":
        if field == "email":
            return "Email : adresse invalide."
        # Les autres messages viennent de nos propres règles (schemas.py) : déjà en français
        return str(ctx.get("error", "Données invalides."))
    if field is None:
        return "Données invalides."
    messages = {
        "missing": f"{label} : champ obligatoire.",
        "string_too_short": f"{label} : {ctx.get('min_length')} caractères minimum.",
        "string_too_long": f"{label} : {ctx.get('max_length')} caractères maximum.",
        "greater_than_equal": f"{label} : doit être au moins {ctx.get('ge')}.",
        "less_than_equal": f"{label} : ne doit pas dépasser {ctx.get('le')}.",
        "literal_error": f"{label} : valeur non autorisée.",
        "int_parsing": f"{label} : doit être un nombre entier.",
        "int_from_float": f"{label} : doit être un nombre entier.",
        "int_type": f"{label} : doit être un nombre entier.",
        "string_type": f"{label} : texte attendu.",
    }
    return messages.get(kind, f"{label} : valeur invalide.")


async def validation_error_handler(request: Request, exc: RequestValidationError):
    first = exc.errors()[0] if exc.errors() else {"type": "", "loc": ("body",)}
    return JSONResponse(status_code=422, content={"detail": message_for(first)})
