/**
 * Fabriques de données pour les tests unitaires du front (équivalent de backend/tests/fabriques.py).
 * Chaque fonction renvoie un objet valide par défaut ; on ne surcharge que ce qui compte pour le test.
 * Fichier sans dépendance à Vitest : il n'est importé que par les fichiers *.spec.ts.
 */
import {
  Amende,
  Emprunt,
  LignePanier,
  LivreResume,
  Page,
  Panier,
  Reservation,
  UtilisateurResume,
} from '../core/models';

export function livreResume(surcharge: Partial<LivreResume> = {}): LivreResume {
  return {
    id_livre: 1,
    titre: 'L’Étranger',
    titre_ar: 'الغريب',
    isbn: '9782070360024',
    id_categorie: 1,
    auteurs: ['Albert Camus'],
    ...surcharge,
  };
}

export function utilisateurResume(surcharge: Partial<UtilisateurResume> = {}): UtilisateurResume {
  return {
    id_utilisateur: 7,
    prenom: 'Salma',
    nom: 'Benali',
    email: 'salma@exemple.ma',
    ...surcharge,
  };
}

export function emprunt(surcharge: Partial<Emprunt> = {}): Emprunt {
  return {
    id_emprunt: 10,
    date_emprunt: '2026-03-01',
    date_retour_prevue: '2026-03-29',
    date_retour_effective: null,
    id_utilisateur: 7,
    code_barre: 'BIB-001-01',
    livre: livreResume(),
    utilisateur: utilisateurResume(),
    en_retard: false,
    jours_retard: 0,
    ...surcharge,
  };
}

export function amende(surcharge: Partial<Amende> = {}): Amende {
  return {
    id_amende: 3,
    montant: 15,
    payee: false,
    id_emprunt: 10,
    emprunt: {
      code_barre: 'BIB-001-01',
      date_emprunt: '2026-03-01',
      date_retour_prevue: '2026-03-29',
      date_retour_effective: '2026-04-01',
      livre: livreResume(),
    },
    utilisateur: utilisateurResume(),
    ...surcharge,
  };
}

export function reservation(surcharge: Partial<Reservation> = {}): Reservation {
  return {
    id_utilisateur: 7,
    id_livre: 1,
    date_reservation: '2026-03-01',
    statut: 'en_attente',
    livre: livreResume(),
    utilisateur: utilisateurResume(),
    ...surcharge,
  };
}

export function lignePanier(surcharge: Partial<LignePanier> = {}): LignePanier {
  return {
    id_panier: 1,
    id_livre: 1,
    type_action: 'achat',
    quantite: 1,
    livre: { ...livreResume(), prix_vente: 50, stock_vente: 5 },
    sous_total: 50,
    ...surcharge,
  };
}

export function panier(lignes: LignePanier[] = [], surcharge: Partial<Panier> = {}): Panier {
  return {
    id_panier: 1,
    statut: 'actif',
    date_creation: '2026-03-01',
    id_utilisateur: 7,
    lignes,
    total: lignes.reduce((s, l) => s + l.sous_total, 0),
    ...surcharge,
  };
}

export function page<T>(items: T[], surcharge: Partial<Page<T>> = {}): Page<T> {
  return { items, total: items.length, page: 1, size: 12, ...surcharge };
}
