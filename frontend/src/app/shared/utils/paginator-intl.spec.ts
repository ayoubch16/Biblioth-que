import { TestBed } from '@angular/core/testing';
import { MatPaginatorIntl } from '@angular/material/paginator';
import { LangueService } from '../../core/i18n/langue.service';
import { PaginatorIntlFr, providePaginatorFr } from './paginator-intl';

describe('PaginatorIntlFr', () => {
  let intl: MatPaginatorIntl;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [providePaginatorFr()] });
    intl = TestBed.inject(MatPaginatorIntl);
    TestBed.flushEffects();
  });

  afterEach(() => {
    TestBed.inject(LangueService).choisir('fr');
    localStorage.clear();
  });

  it('remplace le paginator anglais de Material', () => {
    expect(intl).toBeInstanceOf(PaginatorIntlFr);
    expect(intl.itemsPerPageLabel).toBe('Par page');
    expect(intl.nextPageLabel).toBe('Page suivante');
    expect(intl.previousPageLabel).toBe('Page précédente');
  });

  it('affiche la plage d’éléments « début – fin sur total »', () => {
    expect(intl.getRangeLabel(0, 12, 30)).toBe('1 – 12 sur 30');
    expect(intl.getRangeLabel(2, 12, 30)).toBe('25 – 30 sur 30');
    expect(intl.getRangeLabel(0, 12, 0)).toBe('0 sur 0');
  });

  it('se met à jour au passage en arabe et prévient le paginator', () => {
    const changes = vi.fn();
    intl.changes.subscribe(changes);

    TestBed.inject(LangueService).choisir('ar');
    TestBed.flushEffects();

    expect(intl.itemsPerPageLabel).toBe('لكل صفحة');
    expect(intl.getRangeLabel(0, 12, 30)).not.toContain('sur');
    expect(changes).toHaveBeenCalled();
  });
});
