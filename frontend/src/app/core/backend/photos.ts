import { STORAGE_KEYS } from '../config/app.constants';

/**
 * Photos de profil (data-URL) gardées dans le navigateur.
 * Le backend limite pic_profile à 500 caractères (une URL), trop peu pour une
 * image : la photo n'est donc visible que sur le navigateur où elle a été choisie.
 */
function lire(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.photos) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

export function photoLocale(idUtilisateur: number): string | null {
  return lire()[idUtilisateur] ?? null;
}

export function enregistrerPhoto(idUtilisateur: number, photo: string | null): void {
  const photos = lire();
  if (photo) photos[idUtilisateur] = photo;
  else delete photos[idUtilisateur];
  try {
    localStorage.setItem(STORAGE_KEYS.photos, JSON.stringify(photos));
  } catch {
    // Stockage plein : la photo ne sera pas conservée.
  }
}
