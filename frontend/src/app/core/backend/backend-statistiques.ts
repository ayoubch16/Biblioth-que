/**
 * Statistiques du tableau de bord lues sur le vrai backend.
 *
 * Le backend expose les routes /statistiques/*. Elles remplacent les chiffres calculés
 * à partir du snapshot : emprunts en cours et en retard, emprunts par mois, état du fonds
 * et livres les plus empruntés. Les autres chiffres clés (livres, adhérents, amendes,
 * ventes) restent calculés par le handler mock sur le snapshot, qui est lui aussi issu
 * du backend.
 */
import { DashboardStats, StatutExemplaire } from '../models';
import { livreRow, toLivreResume } from '../mock/mock-mappers';
import { MockDb } from '../mock/mock-db.model';
import { BackendClient } from './backend-client';

interface EmpruntsParMoisBackend {
  mois: string;
  nombre: number;
}

interface EtatDuFondsBackend {
  total: number;
  items: { statut: StatutExemplaire; nombre: number; pourcentage: number }[];
}

interface EmpruntsEnCoursBackend {
  en_cours: number;
  en_retard: number;
}

interface LivreLePlusEmprunteBackend {
  id_livre: number;
  titre: string;
  nombre_emprunts: number;
}

/** Remplace, dans les statistiques calculées par le mock, les données que le backend fournit. */
export async function statistiquesReelles(
  client: BackendClient,
  calculees: DashboardStats,
  db: MockDb,
): Promise<DashboardStats> {
  const [enCours, mois, fonds, top] = await Promise.all([
    client.get<EmpruntsEnCoursBackend>('/statistiques/emprunts-en-cours'),
    client.get<EmpruntsParMoisBackend[]>('/statistiques/emprunts-par-mois'),
    client.get<EtatDuFondsBackend>('/statistiques/etat-du-fonds'),
    client.get<LivreLePlusEmprunteBackend[]>('/statistiques/livres-les-plus-empruntes'),
  ]);

  return {
    ...calculees,
    emprunts_en_cours: enCours.en_cours,
    emprunts_en_retard: enCours.en_retard,
    exemplaires_par_statut: Object.fromEntries(
      fonds.items.map((i) => [i.statut, i.nombre]),
    ) as DashboardStats['exemplaires_par_statut'],
    emprunts_par_mois: mois.map((m) => ({ mois: m.mois, nb_emprunts: m.nombre })),
    top_livres: top.map((t) => ({
      livre: toLivreResume(db, livreRow(db, t.id_livre)),
      nb_emprunts: t.nombre_emprunts,
    })),
  };
}
