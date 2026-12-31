import { TAILLE_MAX_IMAGE, redimensionnerImage } from './image';

describe('redimensionnerImage', () => {
  it('limite la taille acceptée à 5 Mo', () => {
    expect(TAILLE_MAX_IMAGE).toBe(5 * 1024 * 1024);
  });

  it('refuse un fichier qui n’est pas une image', async () => {
    const pdf = new File(['%PDF'], 'cv.pdf', { type: 'application/pdf' });
    await expect(redimensionnerImage(pdf)).rejects.toThrow('Le fichier doit être une image.');
  });

  it('refuse une image de plus de 5 Mo', async () => {
    const grosse = new File(['x'], 'photo.jpg', { type: 'image/jpeg' });
    Object.defineProperty(grosse, 'size', { value: TAILLE_MAX_IMAGE + 1 });
    await expect(redimensionnerImage(grosse)).rejects.toThrow('L’image ne doit pas dépasser 5 Mo.');
  });
});
