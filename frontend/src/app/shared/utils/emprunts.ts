import { AMENDE_PAR_JOUR } from '../../core/config/app.constants';
import { Emprunt, RetourEmprunt } from '../../core/models';
import { traduire, traduireAvec } from '../../core/i18n/langue.service';
import { formatPrix } from '../pipes/prix.pipe';
import { aujourdhui, joursEntre, pluriel } from './dates';
import { InfoStatut } from './statuts';

/** Seuil (en jours) à partir duquel une échéance proche est signalée. */
const ECHEANCE_PROCHE = 3;

/** Statut lisible d'un emprunt : rendu, en retard, échéance proche ou dans les temps. */
export function echeanceEmprunt(e: Emprunt): InfoStatut {
  if (e.date_retour_effective) {
    return e.jours_retard > 0
      ? {
          libelle: `${traduire('Rendu avec')} ${pluriel(e.jours_retard, 'jour')} ${traduire('de retard')}`,
          ton: 'warning',
          icone: 'history',
        }
      : { libelle: traduire('Rendu'), ton: 'neutral', icone: 'task_alt' };
  }
  if (e.en_retard) {
    return {
      libelle: `${traduire('En retard de')} ${pluriel(e.jours_retard, 'jour')}`,
      ton: 'danger',
      icone: 'warning',
    };
  }
  const restants = joursEntre(aujourdhui(), e.date_retour_prevue);
  if (restants === 0) return { libelle: traduire('À rendre aujourd’hui'), ton: 'warning', icone: 'alarm' };
  return {
    libelle: `${pluriel(restants, 'jour')} ${traduire(restants > 1 ? 'restants' : 'restant')}`,
    ton: restants <= ECHEANCE_PROCHE ? 'warning' : 'success',
    icone: 'schedule',
  };
}

/** Montant estimé de l'amende d'un emprunt en retard non rendu (calculée au retour). */
export const amendeEstimee = (e: Emprunt) => (e.en_retard ? e.jours_retard * AMENDE_PAR_JOUR : 0);

/** Message affiché après l'enregistrement d'un retour (avec l'amende éventuelle). */
export function messageRetour({ emprunt, amende }: RetourEmprunt): string {
  const titre = `« ${emprunt.livre.titre} »`;
  return amende
    ? traduireAvec('Retour de {titre} enregistré avec {jours} de retard : amende de {montant} créée.', { titre, jours: pluriel(emprunt.jours_retard, 'jour'), montant: formatPrix(amende.montant) })
    : traduireAvec('Retour de {titre} enregistré.', { titre });
}

/** Lien mailto: de relance pour un emprunt en retard (ouvre le client mail de l'admin). */
export function lienRelance(e: Emprunt): string {
  const sujet = `Relance : retour de « ${e.livre.titre} »`;
  const corps = [
    `Bonjour ${e.utilisateur.prenom},`,
    '',
    `Le livre « ${e.livre.titre} » (exemplaire ${e.code_barre}) devait être rendu ` +
      `il y a ${pluriel(e.jours_retard, 'jour')}.`,
    `Merci de le rapporter à la bibliothèque dès que possible : une amende de ` +
      `${formatPrix(AMENDE_PAR_JOUR)} par jour de retard s'applique (${formatPrix(amendeEstimee(e))} à ce jour).`,
    '',
    'Cordialement,',
    'La bibliothèque',
  ].join('\n');
  return `mailto:${e.utilisateur.email}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`;
}
