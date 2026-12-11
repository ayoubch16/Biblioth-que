"""Remplit un backend FastAPI VIDE avec le jeu de démo du frontend (src/assets/mock/db.json),
uniquement via son API HTTP (aucun accès direct à MySQL).

Prérequis : backend démarré, base vide, un super_admin créé avec
    uv run python -m scripts.create_super_admin --email ... --nom ... --prenom ...

Usage (depuis le dossier frontend) :
    python scripts/seed-backend.py src/assets/mock/db.json <email_super_admin> <mot_de_passe> [url_backend]

Le mot de passe du super_admin (temporaire ou non) devient « password123 », comme
celui de tous les comptes créés. Les dates sont recalées sur aujourd'hui.
"""
import json
import sys
import urllib.error
import urllib.request
from datetime import date, timedelta

DB_PATH, SA_EMAIL, SA_MDP = sys.argv[1:4]
BASE = sys.argv[4] if len(sys.argv) > 4 else "http://localhost:8000"
MDP = "password123"


def appel(methode, chemin, corps=None, token=None):
    data = None if corps is None else json.dumps(corps).encode()
    req = urllib.request.Request(BASE + chemin, data=data, method=methode)
    req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req) as r:
            brut = r.read()
            return json.loads(brut) if brut else None
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"{methode} {chemin} -> {e.code} {e.read().decode()}") from None


def login(email, mdp, espace):
    return appel("POST", f"/auth/{espace}/login", {"email": email, "password": mdp})["access_token"]


def changer_mdp(token, actuel):
    appel("POST", "/compte/changer-mot-de-passe", {"current_password": actuel, "new_password": MDP}, token)


db = json.load(open(DB_PATH, encoding="utf-8"))
delta = (date.today() - date.fromisoformat(db["_meta"]["date_reference"])).days
d = lambda iso: None if iso is None else (date.fromisoformat(iso[:10]) + timedelta(days=delta)).isoformat()

# --- Super admin : mot de passe définitif ---
try:
    sa = login(SA_EMAIL, SA_MDP, "admin")
    if appel("GET", "/compte/moi", token=sa)["doit_changer_mot_de_passe"]:
        changer_mdp(sa, SA_MDP)
        sa = login(SA_EMAIL, MDP, "admin")
except RuntimeError:
    sa = login(SA_EMAIL, MDP, "admin")

# --- Utilisateurs ---
ids_user, tokens = {}, {}
for u in db["utilisateurs"]:
    base = {"nom": u["nom"], "prenom": u["prenom"], "email": u["email"], "telephone": u["telephone"]}
    if u["role"] == "admin":
        res = appel("POST", "/auth/inscription/admin", base, sa)
        ids_user[u["id_utilisateur"]] = res["utilisateur"]["id_utilisateur"]
        tok = login(u["email"], res["mot_de_passe_temporaire"], "admin")
        changer_mdp(tok, res["mot_de_passe_temporaire"])
    else:
        res = appel("POST", "/auth/inscription/adherent", {**base, "mot_de_passe": MDP})
        ids_user[u["id_utilisateur"]] = res["id_utilisateur"]
        tokens[u["id_utilisateur"]] = login(u["email"], MDP, "adherent")

# --- Référentiels ---
ids_cat = {c["id_categorie"]: appel("POST", "/categories", {"nom": c["nom"]}, sa)["id_categorie"] for c in db["categories"]}
ids_ed = {e["id_editeur"]: appel("POST", "/editeurs", {"nom": e["nom"], "pays": e["pays"]}, sa)["id_editeur"] for e in db["editeurs"]}
ids_aut = {
    a["id_auteur"]: appel("POST", "/auteurs", {k: a[k] for k in ("nom", "prenom", "nationalite")}, sa)["id_auteur"]
    for a in db["auteurs"]
}

# --- Livres (stock augmenté de ce que les commandes non annulées vont consommer) ---
statut_cmd = {c["id_commande"]: c["statut"] for c in db["commandes"]}
consomme = {}
for l in db["lignes_commande"]:
    if statut_cmd[l["id_commande"]] != "annulee":
        consomme[l["id_livre"]] = consomme.get(l["id_livre"], 0) + l["quantite"]
nb_ex = {}
for x in db["exemplaires"]:
    nb_ex[x["id_livre"]] = nb_ex.get(x["id_livre"], 0) + 1
ids_livre = {}
for l in db["livres"]:
    ids_livre[l["id_livre"]] = appel("POST", "/catalogue/livres", {
        "isbn": l["isbn"], "titre": l["titre"], "description": l["description"],
        "quantite_totale": nb_ex.get(l["id_livre"], 0), "annee_publication": l["annee_publication"],
        "prix_vente": l["prix_vente"], "stock_vente": l["stock_vente"] + consomme.get(l["id_livre"], 0),
        "id_editeur": ids_ed.get(l["id_editeur"]), "id_categorie": ids_cat.get(l["id_categorie"]),
        "auteur_ids": [ids_aut[a] for a in l["auteurs"]],
    }, sa)["id_livre"]

# --- Exemplaires (tous disponibles d'abord) ---
ids_ex = {}
for x in db["exemplaires"]:
    ids_ex[x["code_barre"]] = appel("POST", "/exemplaires", {
        "code_barre": x["code_barre"], "id_livre": ids_livre[x["id_livre"]], "etat": x["etat"],
    }, sa)["id_exemplaire"]

# --- Emprunts : rendus d'abord (ordre chronologique), puis en cours ---
ids_emp = {}
emprunts = sorted(db["emprunts"], key=lambda e: (e["date_retour_effective"] is None, e["date_emprunt"]))
for e in emprunts:
    res = appel("POST", "/emprunts", {
        "id_utilisateur": ids_user[e["id_utilisateur"]], "id_exemplaire": ids_ex[e["code_barre"]],
        "date_emprunt": d(e["date_emprunt"]), "date_retour_prevue": d(e["date_retour_prevue"]),
    }, sa)
    ids_emp[e["id_emprunt"]] = res["id_emprunt"]
    if e["date_retour_effective"]:
        appel("POST", f"/emprunts/{res['id_emprunt']}/retour", {"date_retour_effective": d(e["date_retour_effective"])}, sa)

for a in db["amendes"]:
    res = appel("POST", "/amendes", {"id_emprunt": ids_emp[a["id_emprunt"]], "montant": a["montant"]}, sa)
    if a["payee"]:
        appel("PATCH", f"/amendes/{res['id_amende']}", {"payee": True}, sa)

# Statuts finaux « reserve » / « perdu »
for x in db["exemplaires"]:
    if x["statut"] in ("reserve", "perdu"):
        appel("PATCH", f"/exemplaires/{ids_ex[x['code_barre']]}", {"statut": x["statut"]}, sa)

# --- Réservations ---
for r in db["reservations"]:
    tok = tokens.get(r["id_utilisateur"])
    if tok is None:
        continue
    try:
        res = appel("POST", "/reservations", {"id_livre": ids_livre[r["id_livre"]]}, tok)
    except RuntimeError as err:  # compte désactivé, etc.
        print("réservation ignorée :", err)
        continue
    if r["statut"] != "en_attente":
        appel("PATCH", f"/reservations/{res['id_reservation']}", {"statut": r["statut"]}, sa)

# --- Commandes ---
chemin = {"en_attente": [], "payee": ["payee"], "expediee": ["payee", "expediee"],
          "livree": ["payee", "expediee", "livree"], "annulee": ["annulee"]}
for c in db["commandes"]:
    tok = tokens.get(c["id_utilisateur"])
    lignes = [{"id_livre": ids_livre[l["id_livre"]], "quantite": l["quantite"]}
              for l in db["lignes_commande"] if l["id_commande"] == c["id_commande"]]
    res = appel("POST", "/commandes", {"lignes": lignes}, tok)
    for s in chemin[c["statut"]]:
        appel("PATCH", f"/commandes/{res['id_commande']}", {"statut": s}, sa)

# --- Paniers actifs ---
for p in db["paniers"]:
    if p["statut"] != "actif":
        continue
    tok = tokens[p["id_utilisateur"]]
    panier = appel("POST", "/paniers", None, tok)
    for l in db["lignes_panier"]:
        if l["id_panier"] == p["id_panier"]:
            appel("POST", f"/paniers/{panier['id_panier']}/lignes", {
                "id_livre": ids_livre[l["id_livre"]], "type_action": l["type_action"], "quantite": l["quantite"],
            }, tok)

# --- Comptes désactivés en dernier ---
for u in db["utilisateurs"]:
    if not u["actif"]:
        appel("PATCH", f"/admin/utilisateurs/{ids_user[u['id_utilisateur']]}", {"actif": False}, sa)

print("Seed terminé :", len(ids_user), "utilisateurs,", len(ids_livre), "livres,", len(ids_ex), "exemplaires,",
      len(ids_emp), "emprunts")
