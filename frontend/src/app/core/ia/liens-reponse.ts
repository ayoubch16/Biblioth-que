/**
 * Découpe une réponse de l'assistant en texte simple et en liens cliquables.
 * Seules les pages de l'application (liste blanche) et les adresses http(s) deviennent
 * des liens : le reste reste du texte, affiché sans interprétation HTML.
 */

export interface SegmentReponse {
  texte: string;
  /** Chemin interne de l'application (routerLink). */
  lien?: string;
  /** Adresse externe (http ou https). */
  url?: string;
}

/** Pages de l'application que l'assistant peut citer (liste blanche). */
const MOTIF_LIEN =
  /(https?:\/\/[^\s,;)\]]+)|(\/(?:catalogue(?:\/\d+)?|connexion|inscription|espace(?:\/(?:emprunts|reservations|panier|commandes|amendes|profil))?)(?![\w/-]))/g;

export function segmenterReponse(texte: string): SegmentReponse[] {
  const segments: SegmentReponse[] = [];
  let fin = 0;
  for (const m of texte.matchAll(MOTIF_LIEN)) {
    const debut = m.index ?? 0;
    if (debut > fin) segments.push({ texte: texte.slice(fin, debut) });
    // La ponctuation qui suit une adresse (ex. « https://… . ») n'en fait pas partie.
    const brut = m[0];
    const lien = brut.replace(/[.!?:]+$/, '');
    if (lien.startsWith('http')) segments.push({ texte: lien, url: lien });
    else segments.push({ texte: lien, lien });
    fin = debut + lien.length;
  }
  if (fin < texte.length) segments.push({ texte: texte.slice(fin) });
  return segments;
}
