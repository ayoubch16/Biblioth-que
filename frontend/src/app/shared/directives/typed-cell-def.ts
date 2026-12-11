import { Directive, input } from '@angular/core';

/**
 * Donne un type aux cellules de mat-table (par défaut, `let row` n'est pas typé).
 * S'ajoute à MatCellDef sur le même sélecteur :
 *   <td mat-cell *matCellDef="let livre; table: livres"> … livre est un Livre … </td>
 */
// Le sélecteur doit être celui de Material pour se greffer sur la même ligne : pas de préfixe « app ».
// eslint-disable-next-line @angular-eslint/directive-selector
@Directive({ selector: '[matCellDef]' })
export class TypedCellDef<T> {
  /** Données du tableau : sert uniquement à inférer le type de la ligne. */
  readonly matCellDefTable = input<readonly T[]>();

  /** Garde de type lue par le compilateur de templates (paramètres imposés par Angular). */
  static ngTemplateContextGuard<T>(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _dir: TypedCellDef<T>,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    ctx: unknown,
  ): ctx is { $implicit: T; index: number } {
    return true;
  }
}
