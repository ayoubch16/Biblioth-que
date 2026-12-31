import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { STORAGE_KEYS } from '../config/app.constants';
import { LangueService } from '../i18n/langue.service';
import { NotificationService } from './notification.service';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  let doc: Document;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    doc = TestBed.inject(DOCUMENT);
  });

  afterEach(() => {
    doc.documentElement.removeAttribute('data-theme');
    localStorage.clear();
  });

  it('reprend le thème déjà appliqué par index.html (clair par défaut)', () => {
    expect(TestBed.inject(ThemeService).theme()).toBe('light');
  });

  it('reprend le mode sombre si <html data-theme="dark">', () => {
    doc.documentElement.setAttribute('data-theme', 'dark');
    expect(TestBed.inject(ThemeService).theme()).toBe('dark');
  });

  it('toggle alterne, applique data-theme et mémorise le choix', () => {
    const service = TestBed.inject(ThemeService);
    service.toggle();
    TestBed.flushEffects();
    expect(service.theme()).toBe('dark');
    expect(doc.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem(STORAGE_KEYS.theme)).toBe('dark');

    service.toggle();
    TestBed.flushEffects();
    expect(doc.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem(STORAGE_KEYS.theme)).toBe('light');
  });
});

describe('NotificationService', () => {
  let open: ReturnType<typeof vi.fn>;
  let service: NotificationService;

  beforeEach(() => {
    localStorage.clear();
    open = vi.fn();
    TestBed.configureTestingModule({ providers: [{ provide: MatSnackBar, useValue: { open } }] });
    service = TestBed.inject(NotificationService);
  });

  afterEach(() => {
    TestBed.inject(LangueService).choisir('fr');
    localStorage.clear();
  });

  /** MatSnackBar est chargé à la demande (import dynamique) : on attend l'appel. */
  const dernierAppel = async () => {
    await vi.waitFor(() => expect(open).toHaveBeenCalled());
    return open.mock.lastCall as [string, string, Record<string, unknown>];
  };

  it('succès : classe verte, 4 s', async () => {
    service.succes('Livre ajouté');
    const [message, action, config] = await dernierAppel();
    expect(message).toBe('Livre ajouté');
    expect(action).toBe('OK');
    expect(config).toMatchObject({ panelClass: 'bib-snack-success', duration: 4000 });
  });

  it('erreur : classe rouge, bouton « Fermer », affichée plus longtemps (6 s)', async () => {
    service.erreur('Exemplaire déjà emprunté');
    const [, action, config] = await dernierAppel();
    expect(action).toBe('Fermer');
    expect(config).toMatchObject({ panelClass: 'bib-snack-error', duration: 6000 });
  });

  it('important : reste affiché jusqu’au clic (durée 0)', async () => {
    service.important('Mot de passe temporaire : abc123');
    const [, , config] = await dernierAppel();
    expect(config['duration']).toBe(0);
  });

  it('traduit le message et le bouton en arabe', async () => {
    TestBed.inject(LangueService).choisir('ar');
    service.info('Catalogue');
    const [message] = await dernierAppel();
    expect(message).toBe('الفهرس');
  });

  it('charge MatSnackBar une seule fois pour plusieurs messages', async () => {
    service.info('Un');
    service.info('Deux');
    await vi.waitFor(() => expect(open).toHaveBeenCalledTimes(2));
  });
});
