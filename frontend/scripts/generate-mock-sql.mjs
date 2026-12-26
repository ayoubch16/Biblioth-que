/**
 * Génère ../backend/scripts/seed_mock.sql (MySQL) à partir de src/assets/mock/db.json.
 *
 * Usage (depuis frontend/) :
 *   node scripts/generate-mock-sql.mjs
 *
 * Même jeu de données que le mock frontend, écrit avec le schéma bilingue du backend
 * (colonnes *_fr / *_ar, pic_profile, mot_de_passe_hash). Le fichier suppose que les
 * migrations sont à jour : « uv run alembic upgrade head » avant de l'exécuter.
 * Le script vérifie les clés étrangères et les règles de gestion avant d'écrire.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DB = resolve(ROOT, 'src/assets/mock/db.json');
const OUTPUT = resolve(ROOT, '../backend/scripts/seed_mock.sql');

/** bcrypt de « password123 » (backend src/core/security.py : hash_password). Tous les comptes démo l'ont. */
const HASH_DEMO = '$2b$12$KIU6E5g0lHEK27F9oetbJOUSskzFit2HkffuOEpqih0iLmULWy5kG';

const db = JSON.parse(readFileSync(DB, 'utf8'));

// --- Vérifications ---------------------------------------------------------------
const erreurs = [];
const ids = (liste, cle) => new Set(liste.map((x) => x[cle]));
const categories = ids(db.categories, 'id_categorie');
const editeurs = ids(db.editeurs, 'id_editeur');
const auteurs = ids(db.auteurs, 'id_auteur');
const livres = ids(db.livres, 'id_livre');
const utilisateurs = ids(db.utilisateurs, 'id_utilisateur');
const codes = new Set(db.exemplaires.map((x) => x.code_barre));
const paniers = ids(db.paniers, 'id_panier');
const commandes = ids(db.commandes, 'id_commande');
const emprunts = ids(db.emprunts, 'id_emprunt');
for (const l of db.livres) {
  if (l.id_editeur != null && !editeurs.has(l.id_editeur)) erreurs.push(`livre ${l.id_livre} : éditeur inconnu`);
  if (l.id_categorie != null && !categories.has(l.id_categorie)) erreurs.push(`livre ${l.id_livre} : catégorie inconnue`);
  for (const a of l.auteurs) if (!auteurs.has(a)) erreurs.push(`livre ${l.id_livre} : auteur ${a} inconnu`);
}
for (const x of db.exemplaires) if (!livres.has(x.id_livre)) erreurs.push(`exemplaire ${x.code_barre} : livre inconnu`);
const emprunteActif = new Map();
for (const e of db.emprunts) {
  if (!utilisateurs.has(e.id_utilisateur)) erreurs.push(`emprunt ${e.id_emprunt} : utilisateur inconnu`);
  if (!codes.has(e.code_barre)) erreurs.push(`emprunt ${e.id_emprunt} : exemplaire inconnu`);
  if (e.date_retour_prevue < e.date_emprunt) erreurs.push(`emprunt ${e.id_emprunt} : dates incohérentes`);
  if (!e.date_retour_effective) {
    if (emprunteActif.has(e.code_barre)) erreurs.push(`exemplaire ${e.code_barre} : deux prêts actifs`);
    emprunteActif.set(e.code_barre, e.id_emprunt);
  }
}
for (const a of db.amendes) if (!emprunts.has(a.id_emprunt)) erreurs.push(`amende ${a.id_amende} : emprunt inconnu`);
for (const r of db.reservations) {
  if (!utilisateurs.has(r.id_utilisateur) || !livres.has(r.id_livre)) erreurs.push(`réservation : référence inconnue`);
}
const actifParUtilisateur = new Set();
for (const p of db.paniers) {
  if (!utilisateurs.has(p.id_utilisateur)) erreurs.push(`panier ${p.id_panier} : utilisateur inconnu`);
  if (p.statut === 'actif') {
    if (actifParUtilisateur.has(p.id_utilisateur)) erreurs.push(`utilisateur ${p.id_utilisateur} : deux paniers actifs`);
    actifParUtilisateur.add(p.id_utilisateur);
  }
}
for (const l of db.lignes_panier) {
  if (!paniers.has(l.id_panier) || !livres.has(l.id_livre)) erreurs.push(`ligne panier : référence inconnue`);
  if (l.type_action === 'reservation' && l.quantite !== 1) erreurs.push(`ligne panier : réservation de quantité ${l.quantite}`);
}
for (const c of db.commandes) if (!utilisateurs.has(c.id_utilisateur)) erreurs.push(`commande ${c.id_commande} : utilisateur inconnu`);
for (const l of db.lignes_commande) {
  if (!commandes.has(l.id_commande) || !livres.has(l.id_livre)) erreurs.push(`ligne commande : référence inconnue`);
}
if (erreurs.length) {
  console.error(erreurs.join('\n'));
  throw new Error(`${erreurs.length} incohérence(s) dans db.json : fichier SQL non écrit.`);
}

// --- Écriture SQL ----------------------------------------------------------------
const sql = (v) => {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'boolean') return v ? '1' : '0';
  if (typeof v === 'number') return String(v);
  return `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "''")}'`;
};
const lignes = (table, colonnes, valeurs) =>
  valeurs.length
    ? `INSERT INTO ${table} (${colonnes.join(', ')}) VALUES\n${valeurs
        .map((v) => `  (${v.map(sql).join(', ')})`)
        .join(',\n')};\n`
    : '';

const idExemplaire = new Map(db.exemplaires.map((x, i) => [x.code_barre, i + 1]));
const exemplaires = db.exemplaires.map((x, i) => [i + 1, x.code_barre, x.etat, x.statut, x.id_livre]);

const sections = [
  ['Catégories', lignes('categorie', ['id_categorie', 'nom_fr', 'nom_ar'], db.categories.map((c) => [c.id_categorie, c.nom, null]))],
  ['Éditeurs', lignes('editeur', ['id_editeur', 'nom_fr', 'nom_ar', 'pays'], db.editeurs.map((e) => [e.id_editeur, e.nom, null, e.pays]))],
  ['Auteurs', lignes('auteur', ['id_auteur', 'nom_fr', 'prenom_fr', 'nom_ar', 'prenom_ar', 'nationalite'], db.auteurs.map((a) => [a.id_auteur, a.nom, a.prenom, a.nom_ar ?? null, a.prenom_ar ?? null, a.nationalite]))],
  ['Utilisateurs', lignes('utilisateur', ['id_utilisateur', 'nom_fr', 'nom_ar', 'prenom_fr', 'prenom_ar', 'email', 'mot_de_passe_hash', 'role', 'pic_profile', 'telephone', 'date_inscription', 'actif', 'doit_changer_mot_de_passe'], db.utilisateurs.map((u) => [u.id_utilisateur, u.nom, null, u.prenom, null, u.email, HASH_DEMO, u.role, u.photo_profil, u.telephone, u.date_inscription, u.actif, false]))],
  ['Livres', lignes('livre', ['id_livre', 'isbn', 'titre_fr', 'titre_ar', 'description_fr', 'description_ar', 'quantite_totale', 'annee_publication', 'prix_vente', 'stock_vente', 'id_editeur', 'id_categorie'], db.livres.map((l) => [l.id_livre, l.isbn, l.titre, l.titre_ar ?? null, l.description, l.description_ar ?? null, l.quantite_totale, l.annee_publication, l.prix_vente, l.stock_vente, l.id_editeur, l.id_categorie]))],
  ['Liens livre-auteur', lignes('livre_auteur', ['id_livre', 'id_auteur'], db.livres.flatMap((l) => l.auteurs.map((a) => [l.id_livre, a])))],
  ['Exemplaires', lignes('exemplaire', ['id_exemplaire', 'code_barre', 'etat', 'statut', 'id_livre'], exemplaires)],
  ['Emprunts', lignes('emprunt', ['id_emprunt', 'id_utilisateur', 'id_exemplaire', 'date_emprunt', 'date_retour_prevue', 'date_retour_effective'], db.emprunts.map((e) => [e.id_emprunt, e.id_utilisateur, idExemplaire.get(e.code_barre), e.date_emprunt, e.date_retour_prevue, e.date_retour_effective]))],
  ['Amendes', lignes('amende', ['id_amende', 'id_emprunt', 'montant', 'payee'], db.amendes.map((a) => [a.id_amende, a.id_emprunt, a.montant, a.payee]))],
  ['Réservations', lignes('reservation', ['id_utilisateur', 'id_livre', 'date_reservation', 'statut'], db.reservations.map((r) => [r.id_utilisateur, r.id_livre, r.date_reservation, r.statut]))],
  ['Paniers', lignes('panier', ['id_panier', 'id_utilisateur', 'statut', 'date_creation'], db.paniers.map((p) => [p.id_panier, p.id_utilisateur, p.statut, p.date_creation]))],
  ['Lignes de panier', lignes('ligne_panier', ['id_panier', 'id_livre', 'type_action', 'quantite'], db.lignes_panier.map((l) => [l.id_panier, l.id_livre, l.type_action, l.quantite]))],
  ['Commandes', lignes('commande', ['id_commande', 'id_utilisateur', 'date_commande', 'statut', 'montant_total'], db.commandes.map((c) => [c.id_commande, c.id_utilisateur, c.date_commande, c.statut, c.montant_total]))],
  ['Lignes de commande', lignes('ligne_commande', ['id_commande', 'id_livre', 'quantite', 'prix_unitaire'], db.lignes_commande.map((l) => [l.id_commande, l.id_livre, l.quantite, l.prix_unitaire]))],
];

// Vidage dans l'ordre inverse des clés étrangères, puis insertion dans l'ordre des dépendances.
const TABLES_VIDEES = [
  'favori', 'jeton_rafraichissement', 'ligne_commande', 'commande', 'ligne_panier', 'panier',
  'reservation', 'amende', 'emprunt', 'livre_auteur', 'exemplaire', 'livre', 'auteur', 'editeur',
  'categorie', 'utilisateur',
];

const entete = `-- Données de démonstration Ex Libris (MySQL) : même jeu que src/assets/mock/db.json.
-- Généré par frontend/scripts/generate-mock-sql.mjs. Ne pas modifier à la main.
--
-- Ordre d'utilisation :
--   1. cd backend && uv run alembic upgrade head     (schéma à jour)
--   2. mysql -u <utilisateur> -p <base> < scripts/seed_mock.sql
--
-- ATTENTION : ce script VIDE les tables listées ci-dessous avant d'insérer les données.
-- Mot de passe de tous les comptes de démonstration : password123
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

${TABLES_VIDEES.map((t) => `TRUNCATE TABLE ${t};`).join('\n')}

`;

const corps = sections
  .filter(([, s]) => s)
  .map(([titre, s]) => `-- ${titre}\n${s}`)
  .join('\n');

writeFileSync(OUTPUT, `${entete}${corps}\nSET FOREIGN_KEY_CHECKS = 1;\n`);
console.log(`OK : ${OUTPUT}`);
console.log(
  `${db.utilisateurs.length} utilisateurs, ${db.livres.length} livres, ${db.exemplaires.length} exemplaires, ${db.emprunts.length} emprunts, ${db.commandes.length} commandes`,
);
