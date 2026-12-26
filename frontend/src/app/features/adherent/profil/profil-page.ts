import { traduire } from '../../../core/i18n/langue.service';
import { NomCompletPipe } from '../../../shared/pipes/nom-complet.pipe';
import { LangueService } from '../../../core/i18n/langue.service';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { finalize } from 'rxjs';
import { ProfilUpdate } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { UtilisateurService } from '../../../core/services/utilisateur.service';
import { Avatar } from '../../../shared/components/avatar/avatar';
import { messageErreurChamp, motsDePasseIdentiques } from '../../../shared/utils/form-errors';
import { redimensionnerImage } from '../../../shared/utils/image';

const MOT_DE_PASSE_MIN = 8;

/** Le mot de passe actuel est exigé dès qu'un nouveau mot de passe est saisi. */
function actuelSiNouveau(group: AbstractControl): ValidationErrors | null {
  const actuel = group.get('mot_de_passe_actuel');
  const nouveau = group.get('mot_de_passe');
  if (!actuel || !nouveau) return null;
  const manquant = nouveau.value !== '' && actuel.value === '';
  if (manquant !== actuel.hasError('required'))
    actuel.setErrors(manquant ? { required: true } : null);
  return null;
}

/** « Mon profil » : informations personnelles, photo et mot de passe. */
@Component({
  selector: 'app-profil-page',
  imports: [NomCompletPipe, 
    ReactiveFormsModule,
    MatFormField,
    MatLabel,
    MatError,
    MatHint,
    MatInput,
    MatButton,
    MatIcon,
    Avatar,
  ],
  templateUrl: './profil-page.html',
  styleUrl: './profil-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfilPage {
  protected readonly langue = inject(LangueService);
  private readonly auth = inject(AuthService);
  private readonly utilisateurs = inject(UtilisateurService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly utilisateur = this.auth.utilisateur;
  private readonly initial = this.auth.utilisateur();

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      prenom: [this.initial?.prenom ?? '', [Validators.required, Validators.maxLength(80)]],
      nom: [this.initial?.nom ?? '', [Validators.required, Validators.maxLength(80)]],
      prenom_ar: [this.initial?.prenom_ar ?? '', Validators.maxLength(80)],
      nom_ar: [this.initial?.nom_ar ?? '', Validators.maxLength(80)],
      telephone: [this.initial?.telephone ?? '', Validators.pattern(/^\+?[\d\s.-]{8,20}$/)],
      mot_de_passe_actuel: [''],
      mot_de_passe: ['', Validators.minLength(MOT_DE_PASSE_MIN)],
      confirmation: [''],
    },
    { validators: [motsDePasseIdentiques('mot_de_passe', 'confirmation'), actuelSiNouveau] },
  );

  /** Mot de passe temporaire (compte créé par un administrateur) à remplacer. */
  protected readonly doitChangerMotDePasse = this.auth.doitChangerMotDePasse;

  /** Photo affichée (data URL), modifiée indépendamment du formulaire. */
  protected readonly photo = signal<string | null>(this.initial?.photo_profil ?? null);
  protected readonly photoModifiee = signal(false);
  protected readonly erreurPhoto = signal<string | null>(null);
  protected readonly enregistrement = signal(false);

  /** Aperçu de l'avatar avec la photo en cours d'édition. */
  protected readonly apercu = computed(() => ({
    prenom: this.utilisateur()?.prenom ?? '',
    nom: this.utilisateur()?.nom ?? '',
    photo_profil: this.photo(),
  }));

  /** Date d'inscription dans la langue affichée (mois en arabe ou en français). */
  protected readonly dateInscription = computed(() => {
    const iso = this.utilisateur()?.date_inscription;
    if (!iso) return null;
    const date = new Date(iso.slice(0, 10) + 'T12:00:00');
    return new Intl.DateTimeFormat(this.langue.estArabe() ? 'ar' : 'fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  });

  protected readonly motDePasseMin = MOT_DE_PASSE_MIN;
  protected readonly messageErreurChamp = messageErreurChamp;

  protected async choisirPhoto(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const fichier = input.files?.[0];
    input.value = ''; // permet de re-sélectionner le même fichier
    if (!fichier) return;
    this.erreurPhoto.set(null);
    try {
      this.photo.set(await redimensionnerImage(fichier));
      this.photoModifiee.set(true);
    } catch (e) {
      this.erreurPhoto.set(e instanceof Error ? e.message : 'Image invalide.');
    }
  }

  protected retirerPhoto(): void {
    this.photo.set(null);
    this.photoModifiee.set(true);
  }

  protected enregistrer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body: ProfilUpdate = {
      prenom: v.prenom.trim(),
      nom: v.nom.trim(),
      nom_ar: v.nom_ar.trim() || null,
      prenom_ar: v.prenom_ar.trim() || null,
      telephone: v.telephone.trim() || null,
      photo_profil: this.photo(),
      ...(v.mot_de_passe
        ? { mot_de_passe: v.mot_de_passe, mot_de_passe_actuel: v.mot_de_passe_actuel }
        : {}),
    };

    this.enregistrement.set(true);
    this.utilisateurs
      .updateProfil(body)
      .pipe(
        finalize(() => this.enregistrement.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (u) => {
          this.auth.majUtilisateur(u);
          this.form.reset({
            prenom: u.prenom,
            prenom_ar: u.prenom_ar ?? '',
            nom: u.nom,
            nom_ar: u.nom_ar ?? '',
            telephone: u.telephone ?? '',
          });
          this.photoModifiee.set(false);
          this.notifications.succes(
            v.mot_de_passe ? traduire('Profil et mot de passe mis à jour.') : traduire('Profil mis à jour.'),
          );
        },
        error: () => undefined, // snackbar globale
      });
  }
}
