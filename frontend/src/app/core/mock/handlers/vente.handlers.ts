/** Panier et commandes. */
import { API_PATHS } from '../../api/api-endpoints';
import { STATUTS_COMMANDE, StatutCommande, TYPES_ACTION, TypeAction } from '../../models';
import { requireAdherent, requireAdmin, requireUser } from '../mock-auth';
import { CommandeRow, LivreRow, MockDb, PanierRow, UtilisateurRow } from '../mock-db.model';
import { toCommande, toPanier, toReservation } from '../mock-mappers';
import { creerReservation } from '../mock-rules';
import { badRequest, conflict, created, forbidden, notFound, ok, route } from '../mock-router';
import {
  asBody,
  matchesSearch,
  nextId,
  now,
  optionalEnum,
  optionalNumber,
  paginate,
  pathId,
  qInt,
  qString,
  requiredEnum,
  requiredNumber,
  today,
} from '../mock-utils';

// =============================================================================
//  PANIER (adhérents actifs uniquement — règle 2)
// =============================================================================

/** Panier actif de l'utilisateur, créé s'il n'existe pas (règle 5 : un seul actif). */
function panierActif(db: MockDb, user: UtilisateurRow): PanierRow {
  let panier = db.paniers.find(
    (p) => p.id_utilisateur === user.id_utilisateur && p.statut === 'actif',
  );
  if (!panier) {
    panier = {
      id_panier: nextId(db.paniers, (p) => p.id_panier),
      statut: 'actif',
      date_creation: today(),
      id_utilisateur: user.id_utilisateur,
    };
    db.paniers.push(panier);
  }
  return panier;
}

/** Vérifie qu'un livre peut être acheté en `quantite` exemplaires (règle 9). */
function verifierAchat(livre: LivreRow, quantite: number): void {
  if (livre.prix_vente === null)
    throw badRequest(`« ${livre.titre} » n’est pas proposé à la vente`);
  if (quantite > livre.stock_vente) {
    throw conflict(
      livre.stock_vente === 0
        ? `« ${livre.titre} » est en rupture de stock`
        : `Stock insuffisant pour « ${livre.titre} » (${livre.stock_vente} disponible${livre.stock_vente > 1 ? 's' : ''})`,
    );
  }
}

/** Quantité normalisée : toujours 1 pour une réservation (règle 6). */
const quantitePour = (type: TypeAction, quantite: number) =>
  type === 'reservation' ? 1 : quantite;

const trouverLivre = (db: MockDb, id: number) => {
  const l = db.livres.find((x) => x.id_livre === id);
  if (!l) throw notFound('Livre introuvable');
  return l;
};

const panierRoutes = [
  route('GET', API_PATHS.panier.panier, (ctx) => {
    const user = requireAdherent(ctx);
    return ok(toPanier(ctx.db, panierActif(ctx.db, user)));
  }),

  route('POST', API_PATHS.panier.lignes, (ctx) => {
    const user = requireAdherent(ctx);
    const { db } = ctx;
    const b = asBody(ctx.body);
    const livre = trouverLivre(db, requiredNumber(b, 'id_livre', 'livre', { entier: true }));
    const type = requiredEnum(b, 'type_action', 'type d’action', TYPES_ACTION);
    const quantite = quantitePour(
      type,
      optionalNumber(b, 'quantite', 'quantité', { entier: true, min: 1 }) ?? 1,
    );

    const panier = panierActif(db, user);
    if (
      db.lignes_panier.some(
        (l) => l.id_panier === panier.id_panier && l.id_livre === livre.id_livre,
      )
    ) {
      throw conflict(`« ${livre.titre} » est déjà dans votre panier`); // règle 6
    }
    if (type === 'achat') verifierAchat(livre, quantite);

    db.lignes_panier.push({
      id_panier: panier.id_panier,
      id_livre: livre.id_livre,
      type_action: type,
      quantite,
    });
    return created(toPanier(db, panier));
  }),

  route('PATCH', API_PATHS.panier.ligne, (ctx) => {
    const user = requireAdherent(ctx);
    const { db } = ctx;
    const panier = panierActif(db, user);
    const idLivre = pathId(ctx.params, 'id_livre');
    const ligne = db.lignes_panier.find(
      (l) => l.id_panier === panier.id_panier && l.id_livre === idLivre,
    );
    if (!ligne) throw notFound('Ce livre n’est pas dans votre panier');

    const b = asBody(ctx.body);
    const type = optionalEnum(b, 'type_action', 'type d’action', TYPES_ACTION) ?? ligne.type_action;
    const quantite = quantitePour(
      type,
      optionalNumber(b, 'quantite', 'quantité', { entier: true, min: 1 }) ?? ligne.quantite,
    );
    if (type === 'achat') verifierAchat(trouverLivre(db, idLivre), quantite);

    ligne.type_action = type;
    ligne.quantite = quantite;
    return ok(toPanier(db, panier));
  }),

  route('DELETE', API_PATHS.panier.ligne, (ctx) => {
    const user = requireAdherent(ctx);
    const { db } = ctx;
    const panier = panierActif(db, user);
    const idLivre = pathId(ctx.params, 'id_livre');
    const avant = db.lignes_panier.length;
    db.lignes_panier = db.lignes_panier.filter(
      (l) => !(l.id_panier === panier.id_panier && l.id_livre === idLivre),
    );
    if (db.lignes_panier.length === avant) throw notFound('Ce livre n’est pas dans votre panier');
    return ok(toPanier(db, panier));
  }),

  /**
   * Validation : les achats deviennent UNE commande (prix copiés, stock décrémenté),
   * les réservations deviennent des réservations « en_attente », le panier passe à « valide ».
   * En cas d'erreur sur une ligne, rien n'est enregistré (rollback de l'intercepteur).
   */
  route('POST', API_PATHS.panier.valider, (ctx) => {
    const user = requireAdherent(ctx);
    const { db } = ctx;
    const panier = panierActif(db, user);
    const lignes = db.lignes_panier.filter((l) => l.id_panier === panier.id_panier);
    if (lignes.length === 0) throw badRequest('Votre panier est vide');

    const achats = lignes.filter((l) => l.type_action === 'achat');
    let commande: CommandeRow | null = null;
    if (achats.length > 0) {
      commande = {
        id_commande: nextId(db.commandes, (c) => c.id_commande),
        date_commande: now(),
        statut: 'en_attente',
        montant_total: 0,
        id_utilisateur: user.id_utilisateur,
      };
      for (const l of achats) {
        const livre = trouverLivre(db, l.id_livre);
        verifierAchat(livre, l.quantite);
        const prix = livre.prix_vente ?? 0;
        livre.stock_vente -= l.quantite; // règle 9
        db.lignes_commande.push({
          id_commande: commande.id_commande,
          id_livre: livre.id_livre,
          quantite: l.quantite,
          prix_unitaire: prix, // règle 8 : prix copié
        });
        commande.montant_total += l.quantite * prix; // règle 7
      }
      db.commandes.push(commande);
    }

    const reservations = lignes
      .filter((l) => l.type_action === 'reservation')
      .map((l) => creerReservation(db, user, l.id_livre));

    panier.statut = 'valide';
    return ok({
      panier: toPanier(db, panier),
      commande: commande && toCommande(db, commande),
      reservations: reservations.map((r) => toReservation(db, r)),
    });
  }),
];

// =============================================================================
//  COMMANDES
// =============================================================================
const TRANSITIONS_COMMANDE: Record<StatutCommande, StatutCommande[]> = {
  en_attente: ['payee', 'annulee'],
  payee: ['expediee', 'annulee'],
  expediee: ['livree'],
  livree: [],
  annulee: [],
};

const parDateDesc = (a: CommandeRow, b: CommandeRow) =>
  b.date_commande.localeCompare(a.date_commande);

const commandesRoutes = [
  route('GET', API_PATHS.commandes.liste, (ctx) => {
    requireAdmin(ctx);
    const { db, query } = ctx;
    const statut = qString(query, 'statut');
    const utilisateur = qInt(query, 'utilisateur');
    const q = qString(query, 'q');
    const items = db.commandes
      .filter(
        (c) =>
          (statut === null || c.statut === statut) &&
          (utilisateur === null || c.id_utilisateur === utilisateur),
      )
      .sort(parDateDesc)
      .map((c) => toCommande(db, c))
      .filter((c) =>
        matchesSearch(
          q,
          String(c.id_commande),
          `${c.utilisateur.prenom} ${c.utilisateur.nom}`,
          c.utilisateur.email,
        ),
      );
    return ok(paginate(items, query));
  }),

  route('GET', API_PATHS.commandes.moi, (ctx) => {
    const user = requireUser(ctx);
    const items = ctx.db.commandes
      .filter((c) => c.id_utilisateur === user.id_utilisateur)
      .sort(parDateDesc)
      .map((c) => toCommande(ctx.db, c));
    return ok(paginate(items, ctx.query));
  }),

  route('GET', API_PATHS.commandes.detail, (ctx) => {
    const user = requireUser(ctx);
    const c = ctx.db.commandes.find((x) => x.id_commande === pathId(ctx.params));
    if (!c) throw notFound('Commande introuvable');
    if (user.role !== 'admin' && c.id_utilisateur !== user.id_utilisateur) {
      throw forbidden('Cette commande ne vous appartient pas');
    }
    return ok(toCommande(ctx.db, c));
  }),

  route('PATCH', API_PATHS.commandes.statut, (ctx) => {
    requireAdmin(ctx);
    const { db } = ctx;
    const c = db.commandes.find((x) => x.id_commande === pathId(ctx.params));
    if (!c) throw notFound('Commande introuvable');
    const statut = requiredEnum(asBody(ctx.body), 'statut', 'statut', STATUTS_COMMANDE);
    if (!TRANSITIONS_COMMANDE[c.statut].includes(statut)) {
      throw conflict(`Impossible de passer une commande de « ${c.statut} » à « ${statut} »`);
    }
    // Une commande annulée remet les livres en stock.
    if (statut === 'annulee') {
      db.lignes_commande
        .filter((l) => l.id_commande === c.id_commande)
        .forEach((l) => {
          const livre = db.livres.find((x) => x.id_livre === l.id_livre);
          if (livre) livre.stock_vente += l.quantite;
        });
    }
    c.statut = statut;
    return ok(toCommande(db, c));
  }),
];

export const venteRoutes = [...panierRoutes, ...commandesRoutes];
