import { Directionality } from '@angular/cdk/bidi';
import { TestBed } from '@angular/core/testing';
import { DirectionLangue } from './direction-langue';
import { LangueService } from './langue.service';

describe('DirectionLangue', () => {
  afterEach(() => {
    TestBed.inject(LangueService).choisir('fr');
    localStorage.clear();
  });

  it('passe en rtl avec l’arabe et revient en ltr avec le français', () => {
    TestBed.configureTestingModule({ providers: [{ provide: Directionality, useClass: DirectionLangue }] });
    const dir = TestBed.inject(Directionality);
    const langue = TestBed.inject(LangueService);
    const emis: string[] = [];
    dir.change.subscribe((v: string) => emis.push(v));

    TestBed.flushEffects();
    expect(dir.value).toBe('ltr');

    langue.choisir('ar');
    TestBed.flushEffects();
    expect(dir.value).toBe('rtl');

    langue.choisir('fr');
    TestBed.flushEffects();
    expect(dir.value).toBe('ltr');
    expect(emis.slice(-2)).toEqual(['rtl', 'ltr']);
  });
});
