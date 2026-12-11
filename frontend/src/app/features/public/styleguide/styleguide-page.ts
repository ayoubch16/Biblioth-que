import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatCard, MatCardContent } from '@angular/material/card';
import { MatChip, MatChipSet } from '@angular/material/chips';
import { MatFormField, MatLabel, MatHint } from '@angular/material/form-field';
import { MatIcon } from '@angular/material/icon';
import { MatInput } from '@angular/material/input';

/**
 * Vitrine du design system (route /design) : sert à valider visuellement les
 * tokens et le thème Material, en clair comme en sombre. Page de développement.
 */
@Component({
  selector: 'app-styleguide-page',
  imports: [
    MatButton,
    MatIconButton,
    MatIcon,
    MatCard,
    MatCardContent,
    MatFormField,
    MatLabel,
    MatHint,
    MatInput,
    MatChipSet,
    MatChip,
  ],
  templateUrl: './styleguide-page.html',
  styleUrl: './styleguide-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StyleguidePage {
  protected readonly couleurs = [
    'bg',
    'surface',
    'surface-sunken',
    'text',
    'text-muted',
    'primary',
    'primary-soft',
    'success',
    'warning',
    'danger',
    'info',
  ] as const;

  protected readonly categories = [1, 2, 3, 4, 5, 6] as const;

  protected readonly statuts = [
    { label: 'Disponible', ton: 'success' },
    { label: 'Emprunté', ton: 'info' },
    { label: 'Réservé', ton: 'warning' },
    { label: 'En retard', ton: 'danger' },
    { label: 'Perdu', ton: 'neutral' },
  ] as const;
}
