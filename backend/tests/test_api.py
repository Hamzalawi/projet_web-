"""Scénario complet de l'API (voir « D. Scénario de test » de la conception)."""
import jwt
import pytest

from security import ALGORITHM, SECRET_KEY


def auth(token):
    return {"Authorization": f"Bearer {token}"}


def register(client, name, email, **contact):
    contact = contact or {"phone": "+216 20 111 222"}
    r = client.post("/auth/register", json={"name": name, "email": email, "password": "motdepasse1", **contact})
    assert r.status_code == 201, r.text
    return r.json()["token"]


BOOK = {"title": "Chimie 1re année", "level": "Lycée", "condition": "Bon état", "price": 12}


# ---------- Visiteur ----------
def test_visiteur_voit_les_livres_sans_coordonnees(client):
    r = client.get("/books")
    assert r.status_code == 200 and len(r.json()) == 4
    texte = r.text.lower()
    assert "phone" not in texte and "instagram" not in texte and "+216" not in texte
    assert client.get("/books?level=Primaire").json()[0]["title"] == "Lecture 4e année primaire"


def test_detail_visiteur(client):
    d = client.get("/books/1").json()
    assert d["is_mine"] is False and d["already_requested"] is False and d["contact"] is None
    assert client.get("/books/9999").status_code == 404


# ---------- Compte ----------
def test_inscription_erreurs_en_francais(client):
    base = {"name": "Amel", "email": "amel@x.tn", "password": "motdepasse1", "phone": "1"}
    cas = [
        ({**base, "email": "pas-un-email"}, "Email : adresse invalide."),
        ({**base, "password": "court"}, "Mot de passe : 8 caractères minimum."),
        ({**base, "phone": ""}, "Indiquez au moins un moyen de contact"),
        ({**base, "name": "A"}, "Nom : 2 caractères minimum."),
        ({k: v for k, v in base.items() if k != "name"}, "Nom : champ obligatoire."),
    ]
    for data, attendu in cas:
        r = client.post("/auth/register", json=data)
        assert r.status_code == 422 and attendu in r.json()["detail"], (data, r.text)


def test_email_deja_utilise(client):
    register(client, "Doublon", "doublon@x.tn")
    r = client.post("/auth/register", json={"name": "Autre", "email": "DOUBLON@x.tn", "password": "motdepasse1", "phone": "1"})
    assert r.status_code == 409 and r.json()["detail"] == "Cet email est déjà utilisé."


def test_connexion(client):
    register(client, "Lina", "lina@x.tn")
    ok = client.post("/auth/login", json={"email": " LINA@x.tn ", "password": "motdepasse1"})
    assert ok.status_code == 200 and ok.json()["user"]["name"] == "Lina" and "password" not in ok.text
    mauvais = client.post("/auth/login", json={"email": "lina@x.tn", "password": "faux"})
    inconnu = client.post("/auth/login", json={"email": "inconnu@x.tn", "password": "faux"})
    assert mauvais.status_code == inconnu.status_code == 401
    assert mauvais.json() == inconnu.json()  # même message : on ne révèle pas si l'email existe


def test_compte_demo_peut_se_connecter(client):
    r = client.post("/auth/login", json={"email": "sami@demo.local", "password": "demo1234"})
    assert r.status_code == 200


def test_me_et_jetons(client):
    token = register(client, "Moez", "moez@x.tn")
    assert client.get("/me", headers=auth(token)).json()["email"] == "moez@x.tn"
    assert client.get("/me").status_code == 401
    assert client.get("/me", headers=auth("n-importe-quoi")).status_code == 401
    expire = jwt.encode({"sub": "1", "exp": 1}, SECRET_KEY, algorithm=ALGORITHM)
    r = client.get("/me", headers=auth(expire))
    assert r.status_code == 401 and "session expirée" in r.json()["detail"]


# ---------- Scénario complet ----------
def test_scenario_vendeur_acheteur(client):
    a = register(client, "Vendeur A", "a@x.tn", phone="+216 55 000 111", instagram="instagram.com/a")
    b = register(client, "Acheteur B", "b@x.tn", facebook="facebook.com/b")

    # Publier : refusé sans jeton, valeurs invalides refusées
    assert client.post("/books", json=BOOK).status_code == 401
    r = client.post("/books", json={**BOOK, "price": -5}, headers=auth(a))
    assert r.status_code == 422 and r.json()["detail"] == "Prix : doit être au moins 0."
    assert client.post("/books", json={**BOOK, "price": 1.5}, headers=auth(a)).status_code == 422
    assert client.post("/books", json={**BOOK, "level": "Master"}, headers=auth(a)).status_code == 422
    r = client.post("/books", json=BOOK, headers=auth(a))
    assert r.status_code == 201 and r.json()["seller_name"] == "Vendeur A"
    book_id = r.json()["id"]

    # A voit son annonce, sans demande
    mine = client.get("/me/books", headers=auth(a)).json()
    assert mine[0]["id"] == book_id and mine[0]["requests_count"] == 0
    assert client.get(f"/books/{book_id}", headers=auth(a)).json()["is_mine"] is True

    # B : pas de coordonnées avant la demande
    d = client.get(f"/books/{book_id}", headers=auth(b)).json()
    assert d["contact"] is None and d["already_requested"] is False and d["is_mine"] is False
    assert "55 000 111" not in client.get("/books").text

    # B demande : coordonnées de A ; A ne peut pas demander son propre livre
    assert client.post(f"/books/{book_id}/request").status_code == 401
    assert client.post(f"/books/{book_id}/request", headers=auth(a)).status_code == 403
    assert client.post("/books/9999/request", headers=auth(b)).status_code == 404
    r = client.post(f"/books/{book_id}/request", headers=auth(b))
    assert r.status_code == 200 and r.json()["contact"]["phone"] == "+216 55 000 111"
    assert r.json()["contact"]["instagram"] == "instagram.com/a"

    # Deuxième demande : mêmes coordonnées, une seule demande en base
    client.post(f"/books/{book_id}/request", headers=auth(b))
    assert client.get("/me/books", headers=auth(a)).json()[0]["requests_count"] == 1

    # B recharge : le livre est dans « Mes demandes », coordonnées toujours visibles
    d = client.get(f"/books/{book_id}", headers=auth(b)).json()
    assert d["already_requested"] is True and d["contact"]["phone"] == "+216 55 000 111"
    demandes = client.get("/me/requests", headers=auth(b)).json()
    assert demandes[0]["book"]["id"] == book_id and demandes[0]["contact"]["phone"] == "+216 55 000 111"

    # Favoris
    assert client.put(f"/books/{book_id}/favorite").status_code == 401
    assert client.put(f"/books/{book_id}/favorite", headers=auth(b)).status_code == 204
    assert client.put(f"/books/{book_id}/favorite", headers=auth(b)).status_code == 204  # sans effet
    assert client.put("/books/9999/favorite", headers=auth(b)).status_code == 404
    assert [x["id"] for x in client.get("/me/favorites", headers=auth(b)).json()] == [book_id]
    assert client.get(f"/books/{book_id}", headers=auth(b)).json()["is_favorite"] is True

    # Modifier : seul le propriétaire ; marquer comme vendu -> disparaît de la liste publique
    assert client.patch(f"/books/{book_id}", json={"status": "vendu"}, headers=auth(b)).status_code == 403
    assert client.patch(f"/books/{book_id}", json={}, headers=auth(a)).status_code == 422
    assert client.patch(f"/books/{book_id}", json={"status": "perdu"}, headers=auth(a)).status_code == 422
    r = client.patch(f"/books/{book_id}", json={"status": "vendu", "price": 10}, headers=auth(a))
    assert r.status_code == 200 and r.json()["status"] == "vendu" and r.json()["price"] == 10
    assert book_id not in [x["id"] for x in client.get("/books").json()]
    assert client.get("/me/books", headers=auth(a)).json()[0]["status"] == "vendu"

    # Livre vendu : un nouvel acheteur est refusé, B (déjà demandé) garde ses coordonnées
    c = register(client, "Acheteur C", "c@x.tn")
    assert client.post(f"/books/{book_id}/request", headers=auth(c)).status_code == 409
    assert client.post(f"/books/{book_id}/request", headers=auth(b)).status_code == 200

    # Remis en vente, puis suppression : seul le propriétaire, et cascade sur demandes/favoris
    client.patch(f"/books/{book_id}", json={"status": "disponible"}, headers=auth(a))
    assert client.delete(f"/books/{book_id}", headers=auth(b)).status_code == 403
    assert client.delete(f"/books/{book_id}").status_code == 401
    assert client.delete(f"/books/{book_id}", headers=auth(a)).status_code == 204
    assert client.get(f"/books/{book_id}").status_code == 404
    assert client.get("/me/requests", headers=auth(b)).json() == []
    assert client.get("/me/favorites", headers=auth(b)).json() == []
    assert client.delete(f"/books/{book_id}/favorite", headers=auth(b)).status_code == 204  # sans effet
