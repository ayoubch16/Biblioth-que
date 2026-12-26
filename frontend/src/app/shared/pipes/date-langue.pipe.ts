import { Pipe, PipeTransform } from '@angular/core';
import { langueCourante } from '../../core/i18n/langue.service';

/** Formats acceptés : mêmes écritures que l'ancien DatePipe, traduites par Intl. */
const FORMATS: Record<string, Intl.DateTimeFormatOptions & { heure?: boolean }> = {
  'd MMM y': { day: 'numeric', month: 'short', year: 'numeric' },
  'd MMM': { day: 'numeric', month: 'short' },
  'd MMMM y': { day: 'numeric', month: 'long', year: 'numeric' },
  'd MMMM': { day: 'numeric', month: 'long' },
  'd MMMM y à HH:mm': { day: 'numeric', month: 'long', year: 'numeric', heure: true },
  'd MMM y, HH:mm': { day: 'numeric', month: 'short', year: 'numeric', heure: true },
  'EEEE d MMMM y à HH:mm': {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    heure: true,
  },
};

/** Date formatée dans la langue affichée (fr-FR ou ar). Une date seule (AAAA-MM-JJ) est lue à midi. */
export function formaterDate(valeur: string | Date | null | undefined, format = 'd MMM y'): string {
  if (!valeur) return '';
  const date =
    typeof valeur === 'string' && valeur.length === 10
      ? new Date(valeur + 'T12:00:00')
      : new Date(valeur);
  if (Number.isNaN(date.getTime())) return '';
  const arabe = langueCourante() === 'ar';
  const locale = arabe ? 'ar' : 'fr-FR';
  const { heure, ...options } = FORMATS[format] ?? FORMATS['d MMM y'];
  const partieDate = new Intl.DateTimeFormat(locale, options).format(date);
  if (!heure) return partieDate;
  const partieHeure = new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
  const liaison = arabe ? ' في ' : format.includes(',') ? ', ' : ' à ';
  return `${partieDate}${liaison}${partieHeure}`;
}

/** {{ date | dateLangue: 'd MMM y' }} : impur, car la langue change sans que la date change. */
@Pipe({ name: 'dateLangue', pure: false })
export class DateLanguePipe implements PipeTransform {
  transform(valeur: string | Date | null | undefined, format = 'd MMM y'): string {
    return formaterDate(valeur, format);
  }
}
