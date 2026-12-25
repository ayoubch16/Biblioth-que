import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { LangueService } from './langue.service';

describe('LangueService', () => {
  let service: LangueService;
  let doc: Document;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    doc = TestBed.inject(DOCUMENT);
    service = TestBed.inject(LangueService);
  });

  afterEach(() => {
    // La langue est un état de module partagé : on la remet en français pour les autres specs.
    service.choisir('fr');
    localStorage.clear();
  });

  it('démarre en français, sans RTL', () => {
    TestBed.flushEffects();
    expect(service.langue()).toBe('fr');
    expect(doc.documentElement.lang).toBe('fr');
    expect(doc.documentElement.dir).toBe('ltr');
    expect(service.t('Catalogue')).toBe('Catalogue');
  });

  it('passe en arabe : texte traduit, page en RTL', () => {
    service.choisir('ar');
    TestBed.flushEffects();
    expect(service.t('Catalogue')).toBe('الفهرس');
    expect(doc.documentElement.dir).toBe('rtl');
    expect(doc.documentElement.lang).toBe('ar');
  });

  it('garde le français pour un texte sans traduction', () => {
    service.choisir('ar');
    expect(service.t('Texte absent du dictionnaire')).toBe('Texte absent du dictionnaire');
  });

  it('choisit le nom arabe seulement en arabe et s’il existe', () => {
    expect(service.nom('Roman', 'رواية')).toBe('Roman');
    service.choisir('ar');
    expect(service.nom('Roman', 'رواية')).toBe('رواية');
    expect(service.nom('Roman', null)).toBe('Roman');
    expect(service.nom('Roman', '')).toBe('Roman');
  });

  it('mémorise la langue choisie', () => {
    service.choisir('ar');
    TestBed.flushEffects();
    expect(localStorage.getItem('exlibris.langue')).toBe('ar');
  });
});
