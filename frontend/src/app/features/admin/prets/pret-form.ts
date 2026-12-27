import { traduire, traduireAvec } from '../../../core/i18n/langue.service';
import { nomComplet } from '../../../shared/pipes/nom-complet.pipe';
import { NomCompletPipe } from '../../../shared/pipes/nom-complet.pipe';
import { TitreLivrePipe, titreDuLivre } from '../../../shared/pipes/titre-livre.pipe';
import { LangueService } from '../../../core/i18n/langue.service';
import { formaterDate } from '../../../shared/pipes/date-langue.pipe';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource, takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  FormGroupDirective,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatAutocomplete, MatAutocompleteTrigger, MatOption } from '@angular/material/autocomplete';
import { MatButton, MatIconButton } from '@angular/material/button';
import { provideNativeDateAdapter } from '@angular/material/core';
import {
  MatDatepicker,
  MatDatepickerInput,
  MatDatepickerToggle,
} from '@angular/material/datepicker';
import {
  MatError,
  MatFormField,
  MatHint,
  MatLabel,
  MatPrefix,
  MatSuffix,
} from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { debounceTime, distinctUntilChanged, filter, finalize, forkJoin, map } from 'rxjs';
import { statutErreur } from '../../../core/api/api-error';
import { DUREE_EMPRUNT_JOURS } from '../../../core/config/app.constants';
import { Emprunt, Exemplaire, Utilisateur } from '../../../core/models';
import { AmendeService } from '../../../core/services/amende.service';
import { EmpruntService } from '../../../core/services/emprunt.service';
import { ExemplaireService } from '../../../core/services/exemplaire.service';
import { NotificationService } from '../../../core/services/notification.service';
import { UtilisateurService } from '../../../core/services/utilisateur.service';
import { Avatar } from '../../../shared/components/avatar/avatar';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { AuteursPipe } from '../../../shared/pipes/auteurs.pipe';
import { PrixPipe } from '../../../shared/pipes/prix.pipe';
import { dansJours, isoDate } from '../../../shared/utils/dates';
import { ErreurApresEnvoi } from '../../../shared/utils/error-state';
import { messageErreurChamp } from '../../../shared/utils/form-errors';
import { ETAT_EXEMPLAIRE, STATUT_EXEMPLAIRE } from '../../../shared/utils/statuts';

/** Le champ adhérent contient du texte tant qu'aucune suggestion n'a été choisie. */
function adherentChoisi(c: AbstractControl<Utilisateur | string>): ValidationErrors | null {
  return typeof c.value === 'string' && c.value.trim() !== '' ? { adherentNonChoisi: true } : null;
}

/** Raison pour laquelle l'exemplaire ne peut pas être prêté (null s'il peut l'être). */
function blocage(x: Exemplaire): string | null {
  if (x.statut === 'emprunte')
    return traduire('Cet exemplaire est déjà emprunté : enregistrez d’abord son retour.');
  if (x.statut === 'perdu') return traduire('Cet exemplaire est déclaré perdu.');
  return null;
}

/**
 * Comptoir · enregistrement d'un prêt.
 * Recherche de l'adhérent (autocomplétion), aperçu de l'exemplaire pendant la
 * saisie du code-barres, date de retour (28 jours par défaut). L'adhérent reste
 * sélectionné après l'enregistrement pour enchaîner plusieurs livres.
 */
@Component({
  selector: 'app-pret-form',
  imports: [NomCompletPipe, TitreLivrePipe, 
    ReactiveFormsModule,
    MatFormField,
    MatLabel,
    MatHint,
    MatError,
    MatPrefix,
    MatSuffix,
    MatInput,
    MatAutocomplete,
    MatAutocompleteTrigger,
    MatOption,
    MatDatepicker,
    MatDatepickerInput,
    MatDatepickerToggle,
    MatButton,
    MatIconButton,
    MatIcon,
    Avatar,
    StatusBadge,
    AuteursPipe,
    PrixPipe,
  ],
  // Adaptateur de dates fourni ici (seul datepicker de l'app) : hors du bundle initial.
  providers: [provideNativeDateAdapter()],
  templateUrl: './pret-form.html',
  styleUrl: './comptoir.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PretForm {
  protected readonly langue = inject(LangueService);
  private readonly utilisateurs = inject(UtilisateurService);
  private readonly emprunts = inject(EmpruntService);
  private readonly amendes = inject(AmendeService);
  private readonly exemplaires = inject(ExemplaireService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  /** Émis après chaque prêt enregistré (la page recharge sa liste). */
  readonly enregistre = output<Emprunt>();

  private readonly champAdherent =
    viewChild.required<ElementRef<HTMLInputElement>>('champAdherent');
  private readonly champCode = viewChild.required<ElementRef<HTMLInputElement>>('champCode');
  private readonly formDir = viewChild.required(FormGroupDirective);

  protected readonly STATUT_EXEMPLAIRE = STATUT_EXEMPLAIRE;
  protected readonly ETAT_EXEMPLAIRE = ETAT_EXEMPLAIRE;
  protected readonly DUREE = DUREE_EMPRUNT_JOURS;
  protected readonly dateMin = dansJours(0);
  protected readonly apresEnvoi = new ErreurApresEnvoi();

  protected readonly form = new FormGroup({
    adherent: new FormControl<Utilisateur | string>('', {
      nonNullable: true,
      validators: [Validators.required, adherentChoisi],
    }),
    code: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    retour: new FormControl<Date>(dansJours(DUREE_EMPRUNT_JOURS), {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });
  protected readonly enCours = signal(false);

  // --- Adhérent -------------------------------------------------------------------
  private readonly valeurAdherent = toSignal(this.form.controls.adherent.valueChanges, {
    initialValue: this.form.controls.adherent.value,
  });
  /** Adhérent sélectionné dans les suggestions (null tant que l'on tape). */
  protected readonly adherent = computed(() => {
    const v = this.valeurAdherent();
    return typeof v === 'string' ? null : v;
  });

  private readonly rechercheAdherent = toSignal(
    this.form.controls.adherent.valueChanges.pipe(
      filter((v): v is string => typeof v === 'string'),
      map((v) => v.trim()),
      debounceTime(250),
      distinctUntilChanged(),
    ),
    { initialValue: '' },
  );

  protected readonly suggestions = rxResource({
    params: () => {
      const q = this.rechercheAdherent();
      return q.length >= 2 ? q : undefined;
    },
    stream: ({ params: q }) =>
      this.utilisateurs.list({ q, role: 'adherent', size: 8 }).pipe(map((p) => p.items)),
  });

  /** Situation de l'adhérent choisi : prêts en cours, retards, amendes impayées. */
  protected readonly situation = rxResource({
    params: () => this.adherent()?.id_utilisateur,
    stream: ({ params: id }) =>
      forkJoin({
        prets: this.emprunts.list({ utilisateur: id, en_cours: true, size: 100 }),
        amendes: this.amendes.list({ utilisateur: id, payee: false, size: 100 }),
      }).pipe(
        map(({ prets, amendes }) => ({
          enCours: prets.total,
          enRetard: prets.items.filter((e) => e.en_retard).length,
          amendes: amendes.items.reduce((total, a) => total + a.montant, 0),
        })),
      ),
  });

  protected readonly afficherAdherent = (u: Utilisateur | string | null): string =>
    typeof u === 'string' ? u : u ? nomComplet(u) : '';

  // --- Exemplaire -----------------------------------------------------------------
  private readonly codeSaisi = toSignal(
    this.form.controls.code.valueChanges.pipe(
      map((v) => v.trim().toUpperCase()),
      debounceTime(300),
      distinctUntilChanged(),
    ),
    { initialValue: '' },
  );

  /** Aperçu de l'exemplaire pendant la saisie (404 = code inconnu, sans snackbar). */
  protected readonly exemplaire = rxResource({
    params: () => {
      const code = this.codeSaisi();
      return code.length >= 3 ? code : undefined;
    },
    stream: ({ params: code }) => this.exemplaires.get(code, { silencieux: true }),
  });

  protected readonly codeInconnu = computed(() => statutErreur(this.exemplaire.error()) === 404);

  protected readonly blocage = computed(() =>
    this.exemplaire.hasValue() ? blocage(this.exemplaire.value()) : null,
  );

  // --- Actions --------------------------------------------------------------------
  protected erreur(champ: 'code' | 'retour'): string {
    return messageErreurChamp(this.form.controls[champ]);
  }

  protected erreurAdherent(): string {
    return this.form.controls.adherent.hasError('adherentNonChoisi')
      ? 'Choisissez un adhérent dans la liste'
      : messageErreurChamp(this.form.controls.adherent);
  }

  /** Une fois l'adhérent choisi, on passe directement au code-barres. */
  protected adherentSelectionne(): void {
    setTimeout(() => this.champCode().nativeElement.focus());
  }

  protected changerAdherent(): void {
    this.form.controls.adherent.reset();
    this.champAdherent().nativeElement.focus();
  }

  protected enregistrer(): void {
    const { adherent, code, retour } = this.form.getRawValue();
    if (this.form.invalid || typeof adherent === 'string' || this.blocage() || this.enCours()) {
      this.form.markAllAsTouched();
      return;
    }
    this.enCours.set(true);
    this.emprunts
      .create({
        id_utilisateur: adherent.id_utilisateur,
        code_barre: code.trim().toUpperCase(),
        date_retour_prevue: isoDate(retour),
      })
      .pipe(
        finalize(() => this.enCours.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (e) => {
          const echeance = formaterDate(e.date_retour_prevue, 'd MMMM');
          this.notifications.succes(
            traduireAvec('Prêt enregistré : « {titre} », à rendre le {echeance}.', { titre: titreDuLivre(e.livre), echeance }),
          );
          // L'adhérent reste sélectionné : on enchaîne avec le livre suivant.
          // resetForm (et non reset) remet aussi « submitted » à false : sinon le
          // code-barres vidé s'afficherait aussitôt en erreur.
          this.formDir().resetForm({ adherent, code: '', retour });
          this.situation.reload();
          this.enregistre.emit(e);
          this.champCode().nativeElement.focus();
        },
        error: () => undefined, // 409 (déjà emprunté…) : snackbar globale
      });
  }
}
