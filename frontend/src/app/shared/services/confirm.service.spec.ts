import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom, of } from 'rxjs';
import { ConfirmDialog } from '../components/confirm-dialog/confirm-dialog';
import { ConfirmService } from './confirm.service';

describe('ConfirmService', () => {
  let open: ReturnType<typeof vi.fn>;

  /** Simule la fermeture de la boîte avec la valeur donnée. */
  function configurer(resultat: unknown) {
    open = vi.fn(() => ({ afterClosed: () => of(resultat) }));
    TestBed.configureTestingModule({ providers: [{ provide: MatDialog, useValue: { open } }] });
    return TestBed.inject(ConfirmService);
  }

  const donnees = { titre: 'Supprimer ?', message: 'Action définitive.', danger: true };

  it('ouvre ConfirmDialog avec les données fournies', async () => {
    const service = configurer(true);
    await firstValueFrom(service.confirmer(donnees));
    expect(open).toHaveBeenCalledWith(
      ConfirmDialog,
      expect.objectContaining({ data: donnees, width: '440px' }),
    );
  });

  it('émet true quand l’utilisateur confirme', async () => {
    expect(await firstValueFrom(configurer(true).confirmer(donnees))).toBe(true);
  });

  it.each([
    ['Annuler', false],
    ['Échap ou clic à l’extérieur', undefined],
  ])('émet false (%s)', async (_cas, resultat) => {
    expect(await firstValueFrom(configurer(resultat).confirmer(donnees))).toBe(false);
  });
});
