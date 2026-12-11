import { HttpErrorResponse } from '@angular/common/http';

/** Élément d'erreur de validation FastAPI (422 : { detail: [{ loc, msg, type }] }). */
interface ValidationItem {
  loc?: (string | number)[];
  msg?: string;
}

const MESSAGES_PAR_STATUT: Record<number, string> = {
  0: 'Impossible de joindre le serveur. Vérifiez votre connexion.',
  400: 'La requête est invalide.',
  401: 'Vous devez vous connecter.',
  403: 'Vous n’avez pas les droits pour effectuer cette action.',
  404: 'Élément introuvable.',
  409: 'Cette action est en conflit avec l’état actuel des données.',
  422: 'Certaines données saisies sont invalides.',
  500: 'Erreur du serveur. Réessayez plus tard.',
};

/**
 * Extrait un message lisible d'une erreur HTTP.
 * Gère le format FastAPI : `detail` texte (HTTPException) ou liste (erreurs de validation 422).
 */
export function messageErreur(erreur: unknown): string {
  const err = erreurHttp(erreur);
  if (!err) return 'Une erreur inattendue est survenue.';

  const detail: unknown = (err.error as { detail?: unknown } | null)?.detail;
  if (typeof detail === 'string' && detail) return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    return (detail as ValidationItem[])
      .map((d) => {
        const champ = d.loc?.filter((p) => p !== 'body').join('.');
        return champ ? `${champ} : ${d.msg ?? 'invalide'}` : (d.msg ?? 'invalide');
      })
      .join(' · ');
  }
  return MESSAGES_PAR_STATUT[err.status] ?? `Erreur ${err.status}`;
}

/**
 * Retrouve la HttpErrorResponse d'origine. Les erreurs remontées par
 * resource()/rxResource() sont encapsulées dans une Error dont la propriété « cause » est l'erreur HTTP.
 */
export function erreurHttp(err: unknown): HttpErrorResponse | null {
  if (err instanceof HttpErrorResponse) return err;
  const cause = (err as { cause?: unknown } | null | undefined)?.cause;
  return cause instanceof HttpErrorResponse ? cause : null;
}

/** Code HTTP d'une erreur (0 si réseau, null si ce n'est pas une erreur HTTP). */
export const statutErreur = (err: unknown): number | null => erreurHttp(err)?.status ?? null;
