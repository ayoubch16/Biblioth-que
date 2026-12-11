import { MockDb, UtilisateurRow } from './mock-db.model';
import { forbidden, MockContext, unauthorized } from './mock-router';

/**
 * Authentification simulée.
 * Le token a la forme « mock.<id_utilisateur>.<aléa> » : ce n'est PAS un JWT,
 * il permet seulement au faux backend de retrouver l'utilisateur.
 */
const PREFIXE = 'mock.';

export const creerToken = (u: UtilisateurRow): string =>
  `${PREFIXE}${u.id_utilisateur}.${Math.random().toString(36).slice(2, 12)}`;

/** Retrouve l'utilisateur à partir de l'en-tête Authorization (null si absent, invalide ou désactivé). */
export function utilisateurDuToken(
  db: MockDb,
  authorization: string | null,
): UtilisateurRow | null {
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token?.startsWith(PREFIXE)) return null;
  const id = Number(token.slice(PREFIXE.length).split('.')[0]);
  const user = db.utilisateurs.find((u) => u.id_utilisateur === id);
  return user?.actif ? user : null;
}

// --- « Dépendances » de sécurité, comme Depends(get_current_user) en FastAPI ---

export function requireUser(ctx: MockContext): UtilisateurRow {
  if (!ctx.user) throw unauthorized();
  return ctx.user;
}

export function requireAdmin(ctx: MockContext): UtilisateurRow {
  const user = requireUser(ctx);
  if (user.role !== 'admin') throw forbidden('Accès réservé aux administrateurs');
  return user;
}

/** Règle 2 : seuls les adhérents actifs empruntent, réservent, ont un panier et commandent. */
export function requireAdherent(ctx: MockContext): UtilisateurRow {
  const user = requireUser(ctx);
  if (user.role !== 'adherent') throw forbidden('Action réservée aux adhérents');
  return user;
}
