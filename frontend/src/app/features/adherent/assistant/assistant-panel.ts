import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButton, MatFabButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatTooltip } from '@angular/material/tooltip';
import { AssistantService, QUESTION_MAX } from '../../../core/ia/assistant.service';

/** Questions proposées quand la conversation est vide. */
const SUGGESTIONS = [
  'Quand dois-je rendre mes livres ?',
  'Ai-je des amendes à payer ?',
  'Quels romans sont disponibles en ce moment ?',
];

/**
 * Assistant (chatbot) de l'espace adhérent : bouton flottant qui ouvre un
 * panneau de discussion. Les réponses sont affichées en texte simple
 * (jamais interprétées comme du HTML).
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
  ],
  templateUrl: './assistant-panel.html',
  styleUrl: './assistant-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(keydown.escape)': 'fermer()' },
})
export class AssistantPanel {
  protected readonly assistant = inject(AssistantService);
  protected readonly ouvert = signal(false);
  protected readonly question = signal('');
  protected readonly suggestions = SUGGESTIONS;
  protected readonly questionMax = QUESTION_MAX;

  private readonly fil = viewChild<ElementRef<HTMLElement>>('fil');
  private readonly champ = viewChild<ElementRef<HTMLTextAreaElement>>('champ');

  constructor() {
    // Garde le dernier message visible.
    afterRenderEffect(() => {
      this.assistant.messages();
      this.assistant.enCours();
      const fil = this.fil()?.nativeElement;
      if (fil) fil.scrollTop = fil.scrollHeight;
    });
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
