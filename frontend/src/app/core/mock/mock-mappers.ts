/**
 * Conversion des lignes brutes de la base en réponses « enrichies », comme le
 * feraient les schémas Pydantic de réponse côté FastAPI.
 */
import {
  Amende,
  Auteur,
  Commande,
  Emprunt,
  Exemplaire,
  Livre,
  LivreResume,
  Panier,
  Reservation,
  Utilisateur,
  UtilisateurResume,
} from '../models';
import {
  AmendeRow,
  CommandeRow,
  EmpruntRow,
  ExemplaireRow,
  LivreRow,
  MockDb,
  PanierRow,
  ReservationRow,
  UtilisateurRow,
} from './mock-db.model';
import { diffDays, integrity, today } from './mock-utils';

// --- Recherches par clé (lèvent une erreur 500 si la donnée est incohérente) ---
export const livreRow = (db: MockDb, id: number) =>
  integrity(
    db.livres.find((l) => l.id_livre === id),
    `livre ${id}`,
  );
export const userRow = (db: MockDb, id: number) =>
  integrity(
    db.utilisateurs.find((u) => u.id_utilisateur === id),
    `utilisateur ${id}`,
  );
export const exemplaireRow = (db: MockDb, code: string) =>
  integrity(
    db.exemplaires.find((x) => x.code_barre === code),
    `exemplaire ${code}`,
  );
export const empruntRow = (db: MockDb, id: number) =>
  integrity(
    db.emprunts.find((e) => e.id_emprunt === id),
    `emprunt ${id}`,
  );

// --- Utilisateurs -------------------------------------------------------------
export function toUtilisateur(u: UtilisateurRow): Utilisateur {
  // Liste explicite des champs : le mot de passe n'est jamais renvoyé.
  return {
    id_utilisateur: u.id_utilisateur,
    nom: u.nom,
    nom_ar: u.nom_ar ?? null,
    prenom: u.prenom,
    prenom_ar: u.prenom_ar ?? null,
    email: u.email,
    role: u.role,
    photo_profil: u.photo_profil,
    telephone: u.telephone,
    date_inscription: u.date_inscription,
    actif: u.actif,
  };
}

export const toUtilisateurResume = (u: UtilisateurRow): UtilisateurResume => ({
  id_utilisateur: u.id_utilisateur,
  nom: u.nom,
  prenom: u.prenom,
  email: u.email,
});

// --- Livres -------------------------------------------------------------------
export function toLivreResume(db: MockDb, l: LivreRow): LivreResume {
  return {
    id_livre: l.id_livre,
    titre: l.titre,
    titre_ar: l.titre_ar ?? null,
    isbn: l.isbn,
    id_categorie: l.id_categorie,
    auteurs: auteursDuLivre(db, l).map((a) => `${a.prenom} ${a.nom}`),
    auteurs_ar: auteursDuLivre(db, l).map((a) => `${a.prenom_ar ?? a.prenom} ${a.nom_ar ?? a.nom}`),
  };
}

function auteursDuLivre(db: MockDb, l: LivreRow): Auteur[] {
  return l.auteurs
    .map((id) => db.auteurs.find((a) => a.id_auteur === id))
    .filter((a): a is Auteur => a !== undefined);
}

export const nbExemplairesDisponibles = (db: MockDb, idLivre: number) =>
  db.exemplaires.filter((x) => x.id_livre === idLivre && x.statut === 'disponible').length;

export function toLivre(db: MockDb, l: LivreRow): Livre {
  const inconnus = db._meta.exemplaires_inconnus === true;
  return {
    id_livre: l.id_livre,
    isbn: l.isbn,
    titre: l.titre,
    titre_ar: l.titre_ar ?? null,
    description: l.description,
    description_ar: l.description_ar ?? null,
    // quantite_totale est tenue à jour : c'est le nombre d'exemplaires.
    quantite_totale: inconnus
      ? l.quantite_totale
      : db.exemplaires.filter((x) => x.id_livre === l.id_livre).length,
    annee_publication: l.annee_publication,
    prix_vente: l.prix_vente,
    stock_vente: l.stock_vente,
    id_editeur: l.id_editeur,
    id_categorie: l.id_categorie,
    editeur: db.editeurs.find((e) => e.id_editeur === l.id_editeur) ?? null,
    categorie: db.categories.find((c) => c.id_categorie === l.id_categorie) ?? null,
    auteurs: l.auteurs
      .map((id) => db.auteurs.find((a) => a.id_auteur === id))
      .filter((a) => a !== undefined),
    nb_exemplaires_disponibles: inconnus
      ? (db._meta.disponibilites_publiques?.[l.id_livre] ?? null)
      : nbExemplairesDisponibles(db, l.id_livre),
  };
}

// --- Exemplaires --------------------------------------------------------------
export const toExemplaire = (db: MockDb, x: ExemplaireRow): Exemplaire => ({
  ...x,
  livre: toLivreResume(db, livreRow(db, x.id_livre)),
});

// --- Emprunts et amendes ------------------------------------------------------
export function toEmprunt(db: MockDb, e: EmpruntRow): Emprunt {
  const exemplaire = exemplaireRow(db, e.code_barre);
  const reference = e.date_retour_effective ?? today();
  const joursRetard = Math.max(0, diffDays(e.date_retour_prevue, reference));
  return {
    ...e,
    livre: toLivreResume(db, livreRow(db, exemplaire.id_livre)),
    utilisateur: toUtilisateurResume(userRow(db, e.id_utilisateur)),
    en_retard: e.date_retour_effective === null && joursRetard > 0,
    jours_retard: joursRetard,
  };
}

export function toAmende(db: MockDb, a: AmendeRow): Amende {
  const e = empruntRow(db, a.id_emprunt);
  const exemplaire = exemplaireRow(db, e.code_barre);
  return {
    ...a,
    emprunt: {
      code_barre: e.code_barre,
      date_emprunt: e.date_emprunt,
      date_retour_prevue: e.date_retour_prevue,
      date_retour_effective: e.date_retour_effective,
      livre: toLivreResume(db, livreRow(db, exemplaire.id_livre)),
    },
    utilisateur: toUtilisateurResume(userRow(db, e.id_utilisateur)),
  };
}

// --- Réservations -------------------------------------------------------------
export const toReservation = (db: MockDb, r: ReservationRow): Reservation => ({
  ...r,
  livre: toLivreResume(db, livreRow(db, r.id_livre)),
  utilisateur: toUtilisateurResume(userRow(db, r.id_utilisateur)),
});

// --- Panier -------------------------------------------------------------------
export function toPanier(db: MockDb, p: PanierRow): Panier {
  const lignes = db.lignes_panier
    .filter((l) => l.id_panier === p.id_panier)
    .map((l) => {
      const livre = livreRow(db, l.id_livre);
      return {
        ...l,
        livre: {
          ...toLivreResume(db, livre),
          prix_vente: livre.prix_vente,
          stock_vente: livre.stock_vente,
        },
        sous_total: l.type_action === 'achat' ? l.quantite * (livre.prix_vente ?? 0) : 0,
      };
    });
  return { ...p, lignes, total: lignes.reduce((s, l) => s + l.sous_total, 0) };
}

// --- Commandes ----------------------------------------------------------------
export const toCommande = (db: MockDb, c: CommandeRow): Commande => ({
  ...c,
  utilisateur: toUtilisateurResume(userRow(db, c.id_utilisateur)),
  lignes: db.lignes_commande
    .filter((l) => l.id_commande === c.id_commande)
    .map((l) => ({ ...l, livre: toLivreResume(db, livreRow(db, l.id_livre)) })),
});
