import { LangueService } from '../../../core/i18n/langue.service';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButton, MatFabButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatTooltip } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { AssistantService, QUESTION_MAX } from '../../../core/ia/assistant.service';
import { segmenterReponse } from '../../../core/ia/liens-reponse';
import { AuthService } from '../../../core/services/auth.service';

/** Écriture de la réponse : nombre de caractères ajoutés à chaque tick, et délai entre deux ticks. */
const CARACTERES_PAR_TICK = 2;
const DELAI_FRAPPE_MS = 25;

/** Questions proposées quand la conversation est vide (adhérent connecté). */
const SUGGESTIONS = [
  'Quand dois-je rendre mes livres ?',
  'Ai-je des amendes à payer ?',
  'Quels romans sont disponibles en ce moment ?',
  'Quels livres avez-vous dans un genre donné ?',
  'Avez-vous des livres d’un auteur donné ?',
];

/** Questions proposées au visiteur non connecté. */
const SUGGESTIONS_VISITEUR = [
  'Avez-vous des romans de science-fiction ?',
  'Le Petit Prince est-il disponible ?',
  'Quels genres proposez-vous ?',
  'Quels livres avez-vous dans un genre donné ?',
  'Avez-vous des livres d’un auteur donné ?',
  'Quels livres sont en vente en ligne ?',
  'Comment réserver un livre ?',
  'Combien coûte un retard ?',
  'Comment m’inscrire ?',
];

/**
 * Assistant (chatbot) : bouton flottant qui ouvre un panneau de discussion.
 * Adhérent connecté : catalogue et compte. Visiteur non connecté : catalogue seulement,
 * avec des liens vers la connexion et l'inscription. Les réponses sont affichées en
 * texte simple (jamais interprétées comme du HTML).
 */
@Component({
  selector: 'app-assistant-panel',
  imports: [
    FormsModule,
    MatFabButton,
    MatIconButton,
    MatButton,
    MatIcon,
    MatProgressSpinner,
    MatTooltip,
    RouterLink,
  ],
  templateUrl: './assistant-panel.html',
  styleUrl: './assistant-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown.escape)': 'fermer()' },
})
export class AssistantPanel {
  protected readonly langue = inject(LangueService);
  protected readonly assistant = inject(AssistantService);
  private readonly auth = inject(AuthService);
  protected readonly visiteur = computed(() => !this.auth.estConnecte());
  protected readonly suggestions = computed(() =>
    this.visiteur() ? SUGGESTIONS_VISITEUR : SUGGESTIONS,
  );
  protected readonly ouvert = signal(false);
  protected readonly question = signal('');
  protected readonly questionMax = QUESTION_MAX;
  protected readonly segments = segmenterReponse;

  /** Réponse en cours d'écriture : index du message et nombre de caractères affichés. */
  private readonly frappe = signal<{ index: number; visibles: number } | null>(null);
  /** Vrai quand la dernière réponse est entièrement écrite (ou qu'aucune n'attend). */
  protected readonly ecritureTerminee = computed(() => {
    const messages = this.assistant.messages();
    const dernier = messages.length - 1;
    if (messages[dernier]?.role !== 'assistant') return true;
    const f = this.frappe();
    return f?.index === dernier && f.visibles >= messages[dernier].texte.length;
  });
  /** Index du dernier message déjà écrit (ou en cours) : évite de le réécrire. */
  private indexFrappe = -1;
  private minuterie: ReturnType<typeof setInterval> | undefined;

  private readonly fil = viewChild<ElementRef<HTMLElement>>('fil');
  private readonly champ = viewChild<ElementRef<HTMLTextAreaElement>>('champ');

  constructor() {
    inject(DestroyRef).onDestroy(() => this.arreterMinuterie());

    // Écrit la nouvelle réponse lettre à lettre.
    effect(() => {
      const messages = this.assistant.messages();
      const index = messages.length - 1;
      const dernier = messages[index];
      if (dernier?.role !== 'assistant') {
        this.indexFrappe = -1;
        this.arreterFrappe();
        return;
      }
      if (index === this.indexFrappe) return;
      this.indexFrappe = index;
      this.demarrerFrappe(index, dernier.texte);
    });

    // Garde le dernier texte visible pendant l'écriture.
    afterRenderEffect(() => {
      this.assistant.messages();
      this.assistant.enCours();
      this.frappe();
      const fil = this.fil()?.nativeElement;
      if (fil) fil.scrollTop = fil.scrollHeight;
    });
  }

  /** Texte à afficher pour un message : la réponse en cours d'écriture n'est montrée qu'en partie. */
  protected texteAffiche(index: number, texte: string): string {
    const f = this.frappe();
    return f && f.index === index ? texte.slice(0, f.visibles) : texte;
  }

  private demarrerFrappe(index: number, texte: string): void {
    this.arreterMinuterie();
    this.frappe.set({ index, visibles: 0 });
    this.minuterie = setInterval(() => {
      const visibles = Math.min((this.frappe()?.visibles ?? 0) + CARACTERES_PAR_TICK, texte.length);
      this.frappe.set({ index, visibles });
      if (visibles >= texte.length) this.arreterMinuterie();
    }, DELAI_FRAPPE_MS);
  }

  private arreterMinuterie(): void {
    clearInterval(this.minuterie);
    this.minuterie = undefined;
  }

  private arreterFrappe(): void {
    this.arreterMinuterie();
    this.frappe.set(null);
  }

  protected basculer(): void {
    this.ouvert.update((o) => !o);
    if (this.ouvert()) setTimeout(() => this.champ()?.nativeElement.focus());
  }

  protected fermer(): void {
    this.ouvert.set(false);
  }

  protected envoyer(texte = this.question()): void {
    if (!texte.trim() || this.assistant.enCours()) return;
    this.question.set('');
    void this.assistant.envoyer(texte);
  }

  /** Entrée envoie, Maj+Entrée passe à la ligne. */
  protected toucheEntree(event: Event): void {
    if ((event as KeyboardEvent).shiftKey) return;
    event.preventDefault();
    this.envoyer();
  }
}
