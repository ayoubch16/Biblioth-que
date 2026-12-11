/** Taille maximale acceptée avant redimensionnement (5 Mo). */
export const TAILLE_MAX_IMAGE = 5 * 1024 * 1024;

/**
 * Recadre une image au centre en carré et la redimensionne (photo de profil).
 * Renvoie une data URL JPEG légère (~20 ko pour 256 px), stockable telle quelle.
 */
export async function redimensionnerImage(
  fichier: File,
  taille = 256,
  qualite = 0.85,
): Promise<string> {
  if (!fichier.type.startsWith('image/')) throw new Error('Le fichier doit être une image.');
  if (fichier.size > TAILLE_MAX_IMAGE) throw new Error('L’image ne doit pas dépasser 5 Mo.');

  const bitmap = await createImageBitmap(fichier);
  const cote = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = taille;
  canvas.height = taille;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Impossible de traiter l’image.');
  ctx.drawImage(
    bitmap,
    (bitmap.width - cote) / 2,
    (bitmap.height - cote) / 2,
    cote,
    cote,
    0,
    0,
    taille,
    taille,
  );
  bitmap.close();
  return canvas.toDataURL('image/jpeg', qualite);
}
