import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { LangueService } from '../../../core/i18n/langue.service';
import { SiteFooter } from './site-footer';

describe('SiteFooter', () => {
  afterEach(() => {
    TestBed.inject(LangueService).choisir('fr');
    localStorage.clear();
  });

  it('suit le changement de langue dans les deux sens', () => {
    TestBed.configureTestingModule({ imports: [SiteFooter], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(SiteFooter);
    const langue = TestBed.inject(LangueService);
    const texte = () => (fixture.nativeElement as HTMLElement).textContent?.replace(/\s+/g, ' ').trim();

    fixture.detectChanges();
    expect(texte()).toContain('Catalogue');
    expect(texte()).toContain('Connexion');

    langue.choisir('ar');
    TestBed.flushEffects();
    fixture.detectChanges();
    expect(texte()).toContain('الفهرس');
    expect(texte()).not.toContain('Catalogue');

    langue.choisir('fr');
    TestBed.flushEffects();
    fixture.detectChanges();
    expect(texte()).toContain('Catalogue');
    expect(texte()).not.toContain('الفهرس');
  });
});
