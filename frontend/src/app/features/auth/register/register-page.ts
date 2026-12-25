import { LangueService, traduireAvec } from '../../../core/i18n/langue.service';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { messageErreur } from '../../../core/api/api-error';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { messageErreurChamp, motsDePasseIdentiques } from '../../../shared/utils/form-errors';
import { AuthShell } from '../components/auth-shell';

const MOT_DE_PASSE_MIN = 8;

/** Inscription publique : crée toujours un compte adhérent. */
@Component({
  selector: 'app-register-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AuthShell,
    MatFormField,
    MatLabel,
    MatError,
    MatHint,
    MatInput,
    MatButton,
    MatIcon,
    MatProgressSpinner,
  ],
  templateUrl: './register-page.html',
  styleUrl: '../auth-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegisterPage {
  protected readonly langue = inject(LangueService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      prenom: ['', [Validators.required, Validators.maxLength(80)]],
      nom: ['', [Validators.required, Validators.maxLength(80)]],
      email: ['', [Validators.required, Validators.email]],
      telephone: ['', Validators.pattern(/^\+?[\d\s.-]{8,20}$/)],
      mot_de_passe: ['', [Validators.required, Validators.minLength(MOT_DE_PASSE_MIN)]],
      confirmation: ['', Validators.required],
    },
    { validators: motsDePasseIdentiques('mot_de_passe', 'confirmation') },
  );

  protected readonly envoi = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly motDePasseMin = MOT_DE_PASSE_MIN;
  protected readonly messageErreurChamp = messageErreurChamp;

  protected soumettre(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.envoi.set(true);
    this.erreur.set(null);
    this.auth
      .register({
        prenom: v.prenom.trim(),
        nom: v.nom.trim(),
        email: v.email.trim(),
        mot_de_passe: v.mot_de_passe,
        telephone: v.telephone.trim() || null,
      })
      .pipe(
        finalize(() => this.envoi.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (u) => {
          this.notifications.succes(traduireAvec('Bienvenue {prenom}, votre compte est créé !', { prenom: u.prenom }));
          void this.router.navigateByUrl(this.auth.accueil());
        },
        error: (err: unknown) => this.erreur.set(messageErreur(err)),
      });
  }
}
