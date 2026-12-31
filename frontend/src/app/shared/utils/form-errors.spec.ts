import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { LangueService, traduire } from '../../core/i18n/langue.service';
import { messageErreurChamp, motsDePasseIdentiques } from './form-errors';

describe('form-errors', () => {
  afterEach(() => {
    TestBed.inject(LangueService).choisir('fr');
    localStorage.clear();
  });

  describe('messageErreurChamp', () => {
    it('renvoie une chaîne vide sans contrôle ou sans erreur', () => {
      expect(messageErreurChamp(null)).toBe('');
      expect(messageErreurChamp(new FormControl('ok', Validators.required))).toBe('');
    });

    it('champ obligatoire', () => {
      expect(messageErreurChamp(new FormControl('', Validators.required))).toBe(
        'Ce champ est obligatoire',
      );
    });

    it('adresse e-mail invalide', () => {
      expect(messageErreurChamp(new FormControl('pas-un-mail', Validators.email))).toBe(
        'Adresse e-mail invalide',
      );
    });

    it('longueurs minimale et maximale avec le nombre de caractères', () => {
      expect(messageErreurChamp(new FormControl('abc', Validators.minLength(8)))).toBe(
        'Au moins 8 caractères',
      );
      expect(messageErreurChamp(new FormControl('abcdef', Validators.maxLength(4)))).toBe(
        'Au plus 4 caractères',
      );
    });

    it('valeurs minimale et maximale', () => {
      expect(messageErreurChamp(new FormControl(0, Validators.min(1)))).toBe('Valeur minimale : 1');
      expect(messageErreurChamp(new FormControl(99, Validators.max(10)))).toBe(
        'Valeur maximale : 10',
      );
    });

    it('format invalide (pattern)', () => {
      expect(messageErreurChamp(new FormControl('12a', Validators.pattern(/^\d+$/)))).toBe(
        'Format invalide',
      );
    });

    it('erreur inconnue : message générique', () => {
      const c = new FormControl('x');
      c.setErrors({ autreProbleme: true });
      expect(messageErreurChamp(c)).toBe('Valeur invalide');
    });

    it('« obligatoire » passe avant les autres erreurs', () => {
      const c = new FormControl('');
      c.setErrors({ required: true, email: true });
      expect(messageErreurChamp(c)).toBe('Ce champ est obligatoire');
    });

    it('traduit le message en arabe', () => {
      TestBed.inject(LangueService).choisir('ar');
      expect(messageErreurChamp(new FormControl('', Validators.required))).toBe(
        traduire('Ce champ est obligatoire'),
      );
    });
  });

  describe('motsDePasseIdentiques', () => {
    function formulaire(mdp: string, conf: string) {
      return new FormGroup(
        {
          motDePasse: new FormControl(mdp),
          confirmation: new FormControl(conf, Validators.required),
        },
        { validators: motsDePasseIdentiques('motDePasse', 'confirmation') },
      );
    }

    it('aucune erreur quand les mots de passe sont identiques', () => {
      const f = formulaire('secret123', 'secret123');
      expect(f.get('confirmation')!.errors).toBeNull();
      expect(f.valid).toBe(true);
    });

    it('pose l’erreur sur le champ de confirmation quand ils diffèrent', () => {
      const f = formulaire('secret123', 'autre');
      const conf = f.get('confirmation')!;
      expect(conf.hasError('motsDePasseDifferents')).toBe(true);
      expect(messageErreurChamp(conf)).toBe('Les mots de passe ne correspondent pas');
    });

    it('retire l’erreur dès que la confirmation est corrigée', () => {
      const f = formulaire('secret123', 'autre');
      f.get('confirmation')!.setValue('secret123');
      expect(f.get('confirmation')!.errors).toBeNull();
    });

    it('ne compare pas tant que la confirmation est vide (garde « obligatoire »)', () => {
      const f = formulaire('secret123', '');
      const conf = f.get('confirmation')!;
      expect(conf.hasError('motsDePasseDifferents')).toBe(false);
      expect(conf.hasError('required')).toBe(true);
    });

    it('ignore un groupe où les champs n’existent pas', () => {
      const f = new FormGroup({}, { validators: motsDePasseIdentiques('a', 'b') });
      expect(f.valid).toBe(true);
    });
  });
});
