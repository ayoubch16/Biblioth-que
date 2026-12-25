import { traduire } from '../i18n/langue.service';
import { HttpErrorResponse } from '@angular/common/http';

/** Élément d'erreur de validation FastAPI (422 : { detail: [{ loc, msg, type }] }). */
interface ValidationItem {
  loc?: (string | number)[];
  msg?: string;
}

const MESSAGES_PAR_STATUT: Record<number, string> = {
  get 0() { return traduire('Impossible de joindre le serveur. Vérifiez votre connexion.'); },
  get 400() { return traduire('La requête est invalide.'); },
  get 401() { return traduire('Vous devez vous connecter.'); },
  get 403() { return traduire('Vous n’avez pas les droits pour effectuer cette action.'); },
  get 404() { return traduire('Élément introuvable.'); },
  get 409() { return traduire('Cette action est en conflit avec l’état actuel des données.'); },
  get 422() { return traduire('Certaines données saisies sont invalides.'); },
  get 500() { return traduire('Erreur du serveur. Réessayez plus tard.'); },
};

/**
 * Extrait un message lisible d'une erreur HTTP.
 * Gère le format FastAPI : `detail` texte (HTTPException) ou liste (erreurs de validation 422).
 */
export function messageErreur(erreur: unknown): string {
  const err = erreurHttp(erreur);
  if (!err) return 'Une erreur inattendue est survenue.';

  const detail: unknown = (err.error as { detail?: unknown } | null)?.detail;
  if (typeof detail === 'string' && detail) return traduire(detail);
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
