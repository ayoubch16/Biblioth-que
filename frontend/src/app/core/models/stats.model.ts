import { LivreResume } from './common.model';
import { StatutExemplaire } from './exemplaire.model';

/** GET /stats/dashboard */
export interface DashboardStats {
  nb_livres: number;
  nb_exemplaires: number;
  nb_adherents_actifs: number;
  exemplaires_par_statut: Record<StatutExemplaire, number>;
  emprunts_en_cours: number;
  emprunts_en_retard: number;
  amendes_impayees: { nombre: number; montant: number };
  ventes_du_mois: { nb_commandes: number; montant: number };
  top_livres: { livre: LivreResume; nb_emprunts: number }[];
  /** Les 12 derniers mois, du plus ancien au plus récent ; mois au format "2026-12". */
  emprunts_par_mois: { mois: string; nb_emprunts: number }[];
}
