import { LangueService } from '../../../core/i18n/langue.service';
import { NomCompletPipe } from '../../../shared/pipes/nom-complet.pipe';
import { TitreLivrePipe } from '../../../shared/pipes/titre-livre.pipe';
import { DateLanguePipe } from '../../../shared/pipes/date-langue.pipe';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel, MatPrefix } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Emprunt, RetourEmprunt } from '../../../core/models';
import { EmpruntService } from '../../../core/services/emprunt.service';
import { StatusBadge } from '../../../shared/components/status-badge/status-badge';
import { PrixPipe } from '../../../shared/pipes/prix.pipe';
import { ErreurApresEnvoi } from '../../../shared/utils/error-state';
import { amendeEstimee, echeanceEmprunt, messageRetour } from '../../../shared/utils/emprunts';

/**
 * Comptoir · enregistrement d'un retour, en deux temps : le code-barres
 * retrouve le prêt en cours, l'admin vérifie (adhérent, retard, amende à venir)
 * puis confirme. Le résultat (avec l'amende éventuelle) reste affiché.
 */
@Component({
  selector: 'app-retour-form',
  imports: [NomCompletPipe, TitreLivrePipe, 
    ReactiveFormsModule,
    DateLanguePipe,
    RouterLink,
    MatFormField,
    MatLabel,
    MatError,
    MatPrefix,
    MatInput,
    MatButton,
    MatIcon,
    StatusBadge,
    PrixPipe,
  ],
  templateUrl: './retour-form.html',
  styleUrl: './comptoir.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RetourForm {
  protected readonly langue = inject(LangueService);
  private readonly emprunts = inject(EmpruntService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Émis après chaque retour enregistré (la page recharge sa liste). */
  readonly enregistre = output<RetourEmprunt>();

  private readonly champCode = viewChild.required<ElementRef<HTMLInputElement>>('champCode');
  /** read: ElementRef, sinon la référence pointe sur le composant MatButton. */
  private readonly boutonConfirmer = viewChild('boutonConfirmer', {
    read: ElementRef<HTMLButtonElement>,
  });

  protected readonly echeanceEmprunt = echeanceEmprunt;
  protected readonly amendeEstimee = amendeEstimee;
  protected readonly apresEnvoi = new ErreurApresEnvoi();

  protected readonly code = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  protected readonly recherche = signal(false);
  protected readonly enCours = signal(false);
  /** Prêt en cours retrouvé, en attente de confirmation. */
  protected readonly emprunt = signal<Emprunt | null>(null);
  /** Code-barres sans prêt en cours. */
  protected readonly introuvable = signal<string | null>(null);
  protected readonly resultat = signal<RetourEmprunt | null>(null);
  protected readonly messageRetour = messageRetour;

  protected chercher(): void {
    if (this.code.invalid || this.recherche()) {
      this.code.markAsDirty();
      return;
    }
    const code = this.code.value.trim().toUpperCase();
    this.resultat.set(null);
    this.introuvable.set(null);
    this.emprunt.set(null);
    this.recherche.set(true);
    this.emprunts
      .list({ code_barre: code, en_cours: true, size: 1 })
      .pipe(
        finalize(() => this.recherche.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((page) => {
        const e = page.items[0];
        if (e) this.afficher(e);
        else this.introuvable.set(code);
      });
  }

  /** Appelé depuis la liste des prêts : prépare la confirmation du retour de cette ligne. */
  preparer(e: Emprunt): void {
    this.code.setValue(e.code_barre);
    this.resultat.set(null);
    this.introuvable.set(null);
    this.afficher(e);
    this.host.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  protected confirmer(): void {
    const e = this.emprunt();
    if (!e || this.enCours()) return;
    this.enCours.set(true);
    this.emprunts
      .retour(e.id_emprunt)
      .pipe(
        finalize(() => this.enCours.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((r) => {
        this.resultat.set(r);
        this.emprunt.set(null);
        this.code.reset();
        this.enregistre.emit(r);
        this.champCode().nativeElement.focus();
      });
  }

  protected annuler(): void {
    this.emprunt.set(null);
    this.champCode().nativeElement.focus();
  }

  private afficher(e: Emprunt): void {
    this.emprunt.set(e);
    // Le bouton n'existe qu'après le rendu : on attend le prochain cycle.
    setTimeout(() => this.boutonConfirmer()?.nativeElement.focus());
  }
}
