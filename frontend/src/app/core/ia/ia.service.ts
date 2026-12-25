import { traduire } from '../i18n/langue.service';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { TimeoutError, firstValueFrom, retry, throwError, timeout, timer } from 'rxjs';
import { environment } from '../../../environments/environment';
import { sansGestionErreur } from '../api/http-context';
import { BackendClient } from '../backend/backend-client';
import { GeminiContent, GeminiPart, GeminiReponse, GeminiRequete } from './gemini.types';
import { IaErreur, MessageIa, OutilIa, SchemaIa } from './ia.model';

/** Nombre maximal d'allers-retours modèle ↔ outils pour une seule question. */
const TOURS_MAX = 6;
/** Délai maximal d'une requête à Gemini (ms). */
const DELAI_MAX = 60_000;
/** Attente avant l'unique nouvel essai quand Gemini est surchargé (503) ou limité (429). */
const ATTENTE_NOUVEL_ESSAI = 2_000;

/**
 * Accès à l'IA générative (Google Gemini) via le proxy /ia (proxy.conf.js avec
 * ng serve, public/proxy.php en production), qui ajoute la clé : elle ne passe
 * jamais par le navigateur. Le jeton de session, s'il existe, est envoyé dans
 * X-Bib-Session ; sans jeton (visiteur), le proxy applique une limite plus basse.
 *
 * Les requêtes n'utilisent pas la gestion d'erreurs globale (pas de snackbar
 * ni de déconnexion sur 401) : chaque erreur devient une IaErreur en français.
 */
@Injectable({ providedIn: 'root' })
export class IaService {
  private readonly http = inject(HttpClient);
  private readonly backend = inject(BackendClient);
  private readonly url = `${environment.iaUrl}/v1beta/models/${environment.iaModele}:generateContent`;

  /**
   * Conversation avec appel d'outils : le modèle peut demander l'exécution
   * d'outils (lecture des données de la bibliothèque) avant de répondre.
   * Renvoie le texte final de l'assistant.
   */
  async discuter(systeme: string, historique: MessageIa[], outils: OutilIa[]): Promise<string> {
    const contents: GeminiContent[] = historique.map((m) => ({
      role: m.role === 'utilisateur' ? 'user' : 'model',
      parts: [{ text: m.texte }],
    }));
    const declarations = outils.map((o) => ({
      name: o.nom,
      description: o.description,
      ...(o.parametres ? { parameters: o.parametres } : {}),
    }));

    for (let tour = 0; tour < TOURS_MAX; tour++) {
      const contenu = await this.generer({
        systemInstruction: { parts: [{ text: systeme }] },
        contents,
        ...(declarations.length ? { tools: [{ functionDeclarations: declarations }] } : {}),
      });

      const appels = contenu.parts.filter((p) => p.functionCall);
      if (appels.length === 0) return texteDe(contenu.parts);

      // Le tour du modèle est renvoyé tel quel (il peut contenir des signatures de raisonnement).
      contents.push(contenu);
      const reponses = await Promise.all(appels.map((p) => executerOutil(outils, p)));
      contents.push({ role: 'user', parts: reponses });
    }
    throw new IaErreur(
      'La question demande trop d’étapes. Essayez de la reformuler plus simplement.',
    );
  }

  /** Une seule requête dont la réponse est un objet JSON conforme au schéma donné. */
  async genererJson<T>(systeme: string, demande: string, schema: SchemaIa): Promise<T> {
    const contenu = await this.generer({
      systemInstruction: { parts: [{ text: systeme }] },
      contents: [{ role: 'user', parts: [{ text: demande }] }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: schema },
    });
    try {
      return JSON.parse(texteDe(contenu.parts)) as T;
    } catch {
      throw new IaErreur('La réponse de l’IA est illisible. Réessayez.');
    }
  }

  private async generer(requete: GeminiRequete): Promise<GeminiContent> {
    let reponse: GeminiReponse;
    try {
      reponse = await this.envoyer(requete).catch(async (err: unknown) => {
        // Jeton de session expiré : on le renouvelle puis on réessaie une fois.
        if (!(err instanceof HttpErrorResponse && err.status === 401 && this.backend.connecte)) {
          throw err;
        }
        await this.backend.rafraichirSession().catch(() => undefined);
        return this.envoyer(requete);
      });
    } catch (err) {
      throw new IaErreur(messageErreurIa(err));
    }
    return contenuDe(reponse);
  }

  private envoyer(requete: GeminiRequete): Promise<GeminiReponse> {
    const jeton = this.backend.jetonAcces;
    const headers = jeton ? new HttpHeaders({ 'X-Bib-Session': jeton }) : undefined;
    return firstValueFrom(
      this.http
        .post<GeminiReponse>(this.url, requete, { context: sansGestionErreur(), headers })
        .pipe(
          timeout(DELAI_MAX),
          retry({
            count: 1,
            delay: (err: unknown) =>
              err instanceof HttpErrorResponse && (err.status === 503 || err.status === 429)
                ? timer(ATTENTE_NOUVEL_ESSAI)
                : throwError(() => err),
          }),
        ),
    );
  }
}

/** Contenu de la réponse du modèle, ou erreur si elle est vide ou bloquée. */
function contenuDe(reponse: GeminiReponse): GeminiContent {
  if (reponse.promptFeedback?.blockReason) {
    throw new IaErreur('Cette demande a été bloquée par le filtre de sécurité de l’IA.');
  }
  const candidat = reponse.candidates?.[0];
  if (!candidat?.content?.parts?.length) {
    if (candidat?.finishReason === 'SAFETY') {
      throw new IaErreur('Cette demande a été bloquée par le filtre de sécurité de l’IA.');
    }
    throw new IaErreur('L’IA n’a pas renvoyé de réponse. Réessayez.');
  }
  return { role: 'model', parts: candidat.content.parts };
}

/** Texte visible d'une réponse (sans le raisonnement interne). */
function texteDe(parts: GeminiPart[]): string {
  return parts
    .filter((p) => typeof p.text === 'string' && !p.thought)
    .map((p) => p.text)
    .join('')
    .trim();
}

/** Exécute un outil demandé par le modèle ; une erreur est renvoyée au modèle, pas levée. */
async function executerOutil(outils: OutilIa[], part: GeminiPart): Promise<GeminiPart> {
  const appel = part.functionCall!;
  const outil = outils.find((o) => o.nom === appel.name);
  let response: Record<string, unknown>;
  if (!outil) {
    response = { erreur: `Outil inconnu : ${appel.name}` };
  } else {
    try {
      response = { resultat: await outil.executer(appel.args ?? {}) };
    } catch {
      response = { erreur: 'Impossible de lire ces données pour le moment.' };
    }
  }
  return {
    functionResponse: { ...(appel.id ? { id: appel.id } : {}), name: appel.name, response },
  };
}

/** Message en français pour une erreur HTTP de l'API Gemini (ou du proxy). */
export function messageErreurIa(err: unknown): string {
  if (err instanceof TimeoutError) {
    return 'L’IA met trop de temps à répondre. Réessayez dans un instant.';
  }
  if (!(err instanceof HttpErrorResponse)) return 'Erreur inattendue de l’IA.';
  const detail = JSON.stringify(err.error ?? '');
  if (err.status === 0 || err.status === 502 || err.status === 504) {
    return traduire('Le service d’IA est injoignable. Vérifiez la connexion Internet.');
  }
  if (err.status === 401 && /Connexion requise/.test(detail)) {
    return 'Session expirée : reconnectez-vous pour utiliser l’IA.';
  }
  if (err.status === 401 || err.status === 403 || /API[ _]?KEY/i.test(detail)) {
    return 'Clé Gemini absente ou invalide (GEMINI_API_KEY en local, bibliotheque-config.php sur le serveur).';
  }
  if (err.status === 429) {
    return 'Limite gratuite de Gemini atteinte. Réessayez dans une minute.';
  }
  if (err.status === 404) {
    return 'Modèle Gemini introuvable : vérifiez « iaModele » dans environment.ts.';
  }
  if (err.status >= 500) {
    return 'Le service d’IA est momentanément surchargé. Réessayez dans un instant.';
  }
  return `L’IA a refusé la requête (erreur ${err.status}).`;
}
