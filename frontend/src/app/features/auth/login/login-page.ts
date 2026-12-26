import { LangueService, traduireAvec } from '../../../core/i18n/langue.service';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel, MatSuffix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { messageErreur } from '../../../core/api/api-error';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { messageErreurChamp } from '../../../shared/utils/form-errors';
import { AuthShell } from '../components/auth-shell';

/** Comptes de démonstration (affichés uniquement en mode mock). */
const COMPTES_DEMO = [
  { libelle: 'Administrateur', email: 'admin@exlibris.ma', icone: 'admin_panel_settings' },
  { libelle: 'Adhérente', email: 'adherent@exlibris.ma', icone: 'person' },
] as const;

@Component({
  selector: 'app-login-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AuthShell,
    MatFormField,
    MatLabel,
    MatError,
    MatSuffix,
    MatInput,
    MatButton,
    MatIconButton,
    MatIcon,
    MatProgressSpinner,
  ],
  templateUrl: './login-page.html',
  styleUrl: '../auth-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginPage {
  protected readonly langue = inject(LangueService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  /** Page demandée avant la redirection vers la connexion (?returnUrl=). */
  readonly returnUrl = input<string>();

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    mot_de_passe: ['', Validators.required],
  });

  protected readonly envoi = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly motDePasseVisible = signal(false);
  protected readonly comptesDemo = environment.useMock ? COMPTES_DEMO : [];
  protected readonly messageErreurChamp = messageErreurChamp;

  protected remplirDemo(email: string): void {
    this.form.setValue({ email, mot_de_passe: 'password123' });
    this.erreur.set(null);
  }

  protected soumettre(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.envoi.set(true);
    this.erreur.set(null);
    this.auth
      .login(this.form.getRawValue())
      .pipe(
        finalize(() => this.envoi.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (u) => {
          if (u.doit_changer_mot_de_passe) {
            // Compte créé par un administrateur : mot de passe temporaire à remplacer.
            this.notifications.info(
              'Choisissez un nouveau mot de passe pour activer votre compte.',
            );
            void this.router.navigateByUrl(this.auth.profil());
            return;
          }
          this.notifications.succes(traduireAvec('Bonjour {prenom} !', { prenom: this.langue.nom(u.prenom, u.prenom_ar) }));
          void this.router.navigateByUrl(this.destination());
        },
        error: (err: unknown) => this.erreur.set(messageErreur(err)),
      });
  }

  /**
   * Retour sur la page demandée (ex. fiche d'un livre), sauf si elle appartient
   * à l'espace de l'autre rôle (le guard renverrait en boucle) ou n'est pas interne.
   */
  private destination(): string {
    const accueil = this.auth.accueil();
    const retour = this.returnUrl();
    const autreEspace = this.auth.estAdmin() ? '/espace' : '/admin';
    const valide =
      !!retour &&
      retour.startsWith('/') &&
      !retour.startsWith('//') &&
      !retour.startsWith(autreEspace) &&
      !retour.startsWith('/connexion');
    return valide ? retour : accueil;
  }
}
