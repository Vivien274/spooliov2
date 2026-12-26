export const LOYALTY_EUROS_PER_POINT = 2;

export interface LoyaltyEligibleItem {
  productId?: number;
  name?: string;
  price: number | string;
  quantity?: number;
  isPack?: boolean;
  isCustomOrder?: boolean;
  isLoyaltyReward?: boolean;
  rewardPointsCost?: number;
}

/**
 * Détermine si un article (panier client ou ligne Stripe) ouvre droit aux points de fidélité.
 * - Compte : produits classiques (productId > 0), packs (isPack), créations personnalisées (isCustomOrder),
 *   et les lignes Stripe correspondantes (où productId n'est pas présent).
 * - Exclut : récompenses de fidélité, frais de livraison, dons de soutien (-1, -2, -3).
 */
export function isLoyaltyEligibleItem(item: LoyaltyEligibleItem): boolean {
  if (!item) return false;

  // Les récompenses de fidélité restent toujours exclues
  if (
    item.isLoyaltyReward ||
    (typeof item.rewardPointsCost === "number" && item.rewardPointsCost > 0) ||
    (typeof item.productId === "number" && item.productId <= -9000)
  ) {
    return false;
  }

  const nameLower = (item.name || "").trim().toLowerCase();

  // Les frais de livraison (ex: line_item Stripe) sont exclus
  if (nameLower.startsWith("frais de livraison")) {
    return false;
  }

  // Les dons de soutien (arrondi, café, don libre) sont exclus
  if (
    item.productId === -1 ||
    item.productId === -2 ||
    item.productId === -3 ||
    nameLower.includes("don de soutien") ||
    nameLower.includes("arrondi solidaire") ||
    nameLower.includes("un café pour l'atelier") ||
    nameLower.includes("un cafe pour l'atelier")
  ) {
    return false;
  }

  // Côté client (productId renseigné) : produits, packs et créations personnalisées comptent
  if (typeof item.productId === "number") {
    return item.productId > 0 || Boolean(item.isPack) || Boolean(item.isCustomOrder);
  }

  // Côté webhook Stripe (productId absent sur les line_items) : tout article non exclu ci-dessus compte
  return true;
}

/**
 * Calcule le nombre de points de fidélité pour un montant en euros (2 € = 1 point).
 */
export function calculateLoyaltyPointsFromAmount(amountEuros: number): number {
  if (!Number.isFinite(amountEuros) || amountEuros <= 0) return 0;
  return Math.floor(amountEuros / LOYALTY_EUROS_PER_POINT);
}

/**
 * Fonction unique de calcul des points de fidélité (fiche produit, panier latéral,
 * page panier, confirmation et webhook Stripe).
 * Règle : 2 € = 1 point sur la somme des articles éligibles (avant remise code promo,
 * hors frais de port, dons et récompenses de fidélité).
 */
export function calculateLoyaltyPoints(items: LoyaltyEligibleItem[]): number {
  if (!Array.isArray(items) || items.length === 0) return 0;

  const eligibleTotal = items
    .filter(isLoyaltyEligibleItem)
    .reduce((acc, item) => {
      const price =
        typeof item.price === "number"
          ? item.price
          : parseFloat(String(item.price || "0"));
      const qty = typeof item.quantity === "number" ? item.quantity : 1;
      if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(qty) || qty <= 0) {
        return acc;
      }
      return acc + price * qty;
    }, 0);

  return calculateLoyaltyPointsFromAmount(eligibleTotal);
}
