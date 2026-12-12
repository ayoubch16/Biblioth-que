/**
 * Format REST de l'API Gemini (generateContent), réduit aux champs utilisés.
 * https://ai.google.dev/api/generate-content
 */
import { SchemaIa } from './ia.model';

export interface GeminiAppelFonction {
  id?: string;
  name: string;
  args?: Record<string, unknown>;
}

export interface GeminiPart {
  text?: string;
  /** Raisonnement interne du modèle : jamais affiché. */
  thought?: boolean;
  functionCall?: GeminiAppelFonction;
  functionResponse?: { id?: string; name: string; response: Record<string, unknown> };
  /** Autres champs (ex. thoughtSignature) : renvoyés tels quels au tour suivant. */
  [champ: string]: unknown;
}

export interface GeminiContent {
  role: 'user' | 'model';
  parts: GeminiPart[];
}

export interface GeminiDeclarationFonction {
  name: string;
  description: string;
  parameters?: SchemaIa;
}

export interface GeminiRequete {
  systemInstruction?: { parts: { text: string }[] };
  contents: GeminiContent[];
  tools?: { functionDeclarations: GeminiDeclarationFonction[] }[];
  generationConfig?: {
    responseMimeType?: 'application/json' | 'text/plain';
    responseSchema?: SchemaIa;
    maxOutputTokens?: number;
  };
}

export interface GeminiReponse {
  candidates?: {
    content?: GeminiContent;
    finishReason?: string;
  }[];
  promptFeedback?: { blockReason?: string };
}
