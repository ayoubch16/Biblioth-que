import { HttpParams } from '@angular/common/http';

type ParamValue = string | number | boolean | null | undefined;

/**
 * Convertit un objet de filtres en HttpParams en ignorant les valeurs vides
 * (undefined, null, chaîne vide) : seuls les filtres réellement saisis partent.
 */
export function toHttpParams(filtres: object = {}): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(filtres) as [string, ParamValue][]) {
    if (value !== undefined && value !== null && value !== '') {
      params = params.set(key, String(value));
    }
  }
  return params;
}
