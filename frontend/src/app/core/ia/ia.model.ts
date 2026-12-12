/**
 * Types de la couche IA, indépendants du fournisseur (Gemini aujourd'hui).
 * Changer de fournisseur ne touche que ia.service.ts et gemini.types.ts.
 */

/** Un message de la conversation, tel qu'affiché dans le panneau de l'assistant. */
export interface MessageIa {
  role: 'utilisateur' | 'assistant';
  texte: string;
}

/** Schéma (sous-ensemble OpenAPI accepté par Gemini) d'un paramètre ou d'une réponse JSON. */
export interface SchemaIa {
  type: 'STRING' | 'INTEGER' | 'NUMBER' | 'BOOLEAN' | 'OBJECT' | 'ARRAY';
  description?: string;
  properties?: Record<string, SchemaIa>;
  required?: string[];
  items?: SchemaIa;
}

/**
 * Outil que le modèle peut appeler pendant une conversation.
 * Les outils de l'assistant sont tous en lecture seule.
 */
export interface OutilIa {
  nom: string;
  description: string;
  /** Schéma OBJECT des arguments ; absent si l'outil n'en prend pas. */
  parametres?: SchemaIa;
  executer(args: Record<string, unknown>): Promise<unknown>;
}

/** Erreur de la couche IA, avec un message en français prêt à afficher. */
export class IaErreur extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'IaErreur';
  }
}
