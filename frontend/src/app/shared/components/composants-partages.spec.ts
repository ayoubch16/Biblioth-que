import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { LangueService } from '../../core/i18n/langue.service';
import { ThemeService } from '../../core/services/theme.service';
import { STATUT_EXEMPLAIRE } from '../utils/statuts';
import { Avatar, AvatarPersonne } from './avatar/avatar';
import { ConfirmDialog, ConfirmDialogData } from './confirm-dialog/confirm-dialog';
import { EmptyState } from './empty-state/empty-state';
import { StatCard } from './stat-card/stat-card';
import { StatusBadge } from './status-badge/status-badge';
import { ThemeToggle } from './theme-toggle/theme-toggle';

/** Texte visible d'un composant, espaces normalisés. */
const texte = (f: ComponentFixture<unknown>) =>
  ((f.nativeElement as HTMLElement).textContent ?? '').replace(/\s+/g, ' ').trim();

const el = (f: ComponentFixture<unknown>) => f.nativeElement as HTMLElement;

describe('composants partagés', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  afterEach(() => {
    TestBed.inject(LangueService).choisir('fr');
    document.documentElement.removeAttribute('data-theme');
    localStorage.clear();
  });

  describe('StatusBadge', () => {
    it('affiche un statut prédéfini : libellé, icône et ton', () => {
      const f = TestBed.createComponent(StatusBadge);
      f.componentRef.setInput('info', STATUT_EXEMPLAIRE.disponible);
      f.detectChanges();
      expect(el(f).querySelector('mat-icon')?.textContent).toBe('check_circle');
      expect(el(f).querySelector('span')?.textContent?.trim()).toBe('Disponible');
      expect(el(f).getAttribute('data-ton')).toBe('success');
    });

    it('sans statut : ton et icône fournis, libellé projeté', () => {
      @Component({
        imports: [StatusBadge],
        template: `<app-status-badge ton="danger" icone="warning">En retard</app-status-badge>`,
      })
      class Hote {}
      const f = TestBed.createComponent(Hote);
      f.detectChanges();
      const badge = el(f).querySelector('app-status-badge')!;
      expect(badge.getAttribute('data-ton')).toBe('danger');
      expect(badge.querySelector('mat-icon')?.textContent).toBe('warning');
      expect(badge.querySelector('span')?.textContent?.trim()).toBe('En retard');
    });

    it('ton neutre et pas d’icône par défaut', () => {
      const f = TestBed.createComponent(StatusBadge);
      f.detectChanges();
      expect(el(f).getAttribute('data-ton')).toBe('neutral');
      expect(el(f).querySelector('mat-icon')).toBeNull();
    });
  });

  describe('EmptyState', () => {
    it('affiche le titre, le message et l’icône', () => {
      const f = TestBed.createComponent(EmptyState);
      f.componentRef.setInput('titre', 'Aucun livre trouvé');
      f.componentRef.setInput('message', 'Essayez une autre recherche.');
      f.detectChanges();
      expect(el(f).querySelector('h2')?.textContent).toBe('Aucun livre trouvé');
      expect(el(f).querySelector('.message')?.textContent).toBe('Essayez une autre recherche.');
      expect(el(f).querySelector('mat-icon')?.textContent).toBe('search_off');
      expect(el(f).getAttribute('role')).toBeNull();
    });

    it('sans message : pas de paragraphe vide', () => {
      const f = TestBed.createComponent(EmptyState);
      f.componentRef.setInput('titre', 'Vide');
      f.detectChanges();
      expect(el(f).querySelector('.message')).toBeNull();
    });

    it('variante erreur : annoncée aux lecteurs d’écran (role="alert")', () => {
      const f = TestBed.createComponent(EmptyState);
      f.componentRef.setInput('titre', 'Erreur de chargement');
      f.componentRef.setInput('variante', 'erreur');
      f.detectChanges();
      expect(el(f).getAttribute('role')).toBe('alert');
    });
  });

  describe('Avatar', () => {
    const creer = (personne: AvatarPersonne, taille?: number) => {
      const f = TestBed.createComponent(Avatar);
      f.componentRef.setInput('personne', personne);
      if (taille) f.componentRef.setInput('taille', taille);
      f.detectChanges();
      return f;
    };

    it('sans photo : initiales en majuscules sur une couleur de la palette', () => {
      const f = creer({ prenom: 'salma', nom: 'benali' });
      const span = el(f).querySelector<HTMLElement>('.avatar--initiales')!;
      expect(span.textContent).toBe('SB');
      expect(span.getAttribute('aria-hidden')).toBe('true');
      expect(span.style.background).toMatch(/^var\(--bib-cat-[1-6]\)$/);
    });

    it('la couleur est stable pour une même personne', () => {
      const a = el(creer({ prenom: 'Salma', nom: 'Benali' })).querySelector<HTMLElement>('span')!;
      const b = el(creer({ prenom: 'Salma', nom: 'Benali' })).querySelector<HTMLElement>('span')!;
      expect(a.style.background).toBe(b.style.background);
    });

    it('avec photo : image décorative (alt vide) à la taille demandée', () => {
      const f = creer(
        { prenom: 'Salma', nom: 'Benali', photo_profil: 'data:image/jpeg;base64,xx' },
        48,
      );
      const img = el(f).querySelector<HTMLImageElement>('img')!;
      expect(img.getAttribute('src')).toBe('data:image/jpeg;base64,xx');
      expect(img.getAttribute('alt')).toBe('');
      expect(img.style.getPropertyValue('--taille')).toBe('48px');
      expect(el(f).querySelector('.avatar--initiales')).toBeNull();
    });
  });

  describe('ConfirmDialog', () => {
    const creer = (data: ConfirmDialogData) => {
      TestBed.overrideProvider(MAT_DIALOG_DATA, { useValue: data });
      TestBed.overrideProvider(MatDialogRef, { useValue: { close: vi.fn() } });
      const f = TestBed.createComponent(ConfirmDialog);
      f.detectChanges();
      return f;
    };

    it('affiche titre, message et boutons par défaut', () => {
      const f = creer({ titre: 'Rendre le livre ?', message: 'Le retour sera enregistré.' });
      expect(texte(f)).toContain('Rendre le livre ?');
      expect(texte(f)).toContain('Le retour sera enregistré.');
      const boutons = [...el(f).querySelectorAll('button')].map((b) => b.textContent?.trim());
      expect(boutons).toEqual(['Annuler', 'Confirmer']);
      expect(el(f).querySelector('.danger')).toBeNull();
    });

    it('action destructive : icône d’avertissement, bouton rouge, libellés personnalisés', () => {
      const f = creer({
        titre: 'Supprimer',
        message: 'Définitif.',
        danger: true,
        confirmer: 'Supprimer',
        annuler: 'Garder',
      });
      expect(el(f).querySelector('h2 mat-icon')?.textContent).toBe('warning');
      const boutons = [...el(f).querySelectorAll('button')].map((b) => b.textContent?.trim());
      expect(boutons).toEqual(['Garder', 'Supprimer']);
      expect(el(f).querySelector('button.danger')?.textContent?.trim()).toBe('Supprimer');
    });
  });

  describe('ThemeToggle', () => {
    it('bascule le thème au clic et adapte l’icône et le libellé', () => {
      const f = TestBed.createComponent(ThemeToggle);
      f.detectChanges();
      const bouton = el(f).querySelector('button')!;
      expect(bouton.getAttribute('aria-label')).toBe('Passer en mode sombre');
      expect(bouton.textContent?.trim()).toBe('dark_mode');

      bouton.click();
      f.detectChanges();
      expect(TestBed.inject(ThemeService).theme()).toBe('dark');
      expect(bouton.getAttribute('aria-label')).toBe('Passer en mode clair');
      expect(bouton.textContent?.trim()).toBe('light_mode');
    });
  });

  describe('StatCard', () => {
    @Component({
      imports: [StatCard],
      template: `<app-stat-card
        libelle="Emprunts en retard"
        [valeur]="valeur()"
        ton="danger"
        icone="warning"
        detail="à relancer"
        [lien]="lien()"
        [parametres]="{ vue: 'retard' }"
        [chargement]="chargement()"
      />`,
    })
    class Hote {
      readonly valeur = signal<number | string>(4);
      readonly lien = signal<string | null>(null);
      readonly chargement = signal(false);
    }

    it('affiche le libellé, la valeur, le détail et le ton', () => {
      const f = TestBed.createComponent(Hote);
      f.detectChanges();
      expect(el(f).querySelector('.libelle')?.textContent).toBe('Emprunts en retard');
      expect(el(f).querySelector('.valeur')?.textContent).toBe('4');
      expect(el(f).querySelector('.valeur')?.getAttribute('data-ton')).toBe('danger');
      expect(el(f).querySelector('.detail')?.textContent).toBe('à relancer');
      expect(el(f).querySelector('a')).toBeNull();
    });

    it('avec un lien : toute la tuile est cliquable, paramètres compris', () => {
      const f = TestBed.createComponent(Hote);
      f.componentInstance.lien.set('/admin/prets');
      f.detectChanges();
      const a = el(f).querySelector('a.tuile')!;
      expect(a.getAttribute('href')).toBe('/admin/prets?vue=retard');
    });

    it('pendant le chargement : squelette à la place de la valeur', () => {
      const f = TestBed.createComponent(Hote);
      f.componentInstance.chargement.set(true);
      f.detectChanges();
      expect(el(f).querySelector('.valeur')).toBeNull();
      expect(el(f).querySelector('app-skeleton')).not.toBeNull();
    });
  });
});
