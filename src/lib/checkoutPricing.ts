import { resolveVariationsPack } from "./variationsPack";
import { resolveWaterproofOption } from "./waterproofOption";
import { verifyCustomOrderToken } from "./customOrderToken";
import { DEFAULT_SHIPPING_CONFIG, type ShippingConfig } from "../types/shipping";
import type { Pack } from "../types/packs";

export const DB_UNAVAILABLE_MESSAGE =
  "Petit souci technique, réessaie dans un instant.";

export const PRICE_CHANGED_MESSAGE =
  "Un ou plusieurs prix ont changé. Ton panier a été mis à jour : vérifie le nouveau total avant de payer.";

export class DatabaseUnavailableError extends Error {
  readonly status = 503;
  readonly code = "DB_UNAVAILABLE";
  constructor(causeMessage?: string) {
    super(DB_UNAVAILABLE_MESSAGE);
    this.name = "DatabaseUnavailableError";
    if (causeMessage) {
      this.cause = causeMessage;
    }
  }
}

export class CheckoutValidationError extends Error {
  readonly status = 400;
  readonly code = "VALIDATION_ERROR";
  constructor(message: string) {
    super(message);
    this.name = "CheckoutValidationError";
  }
}

export interface PriceChangeItem {
  id?: string;
  productId: number;
  slug: string;
  name: string;
  oldPrice: string;
  newPrice: string;
}

export class PriceMismatchError extends Error {
  readonly status = 409;
  readonly code = "PRICE_CHANGED";
  readonly updatedItems: PriceChangeItem[];
  constructor(updatedItems: PriceChangeItem[]) {
    super(PRICE_CHANGED_MESSAGE);
    this.name = "PriceMismatchError";
    this.updatedItems = updatedItems;
  }
}

export interface CheckoutInputItem {
  id?: string | number;
  productId?: number;
  slug?: string;
  name?: string;
  quantity?: unknown;
  selectedOptions?: Record<string, unknown>;
  displayedPrice?: string | number;
  /** Legacy client field — used ONLY for price-change detection, NEVER for billing */
  price?: string | number;
  isPack?: boolean;
  packId?: string;
  isCustomOrder?: boolean;
  customOrderToken?: string;
  isLoyaltyReward?: boolean;
  rewardPointsCost?: number;
  loyaltyCardId?: string;
  /** Explicit donation amount for free donations (productId === -3) */
  donationAmount?: string | number;
}

export interface CheckoutInput {
  items: unknown;
  shippingMethod?: unknown;
  selectedRelay?: {
    id?: string;
    name?: string;
    address?: string;
    cp?: string;
    ville?: string;
  } | null;
  pickupSlot?: string | null;
  promoCode?: string | null;
  giftCardCode?: string | null;
}

export interface DbProductRecord {
  id: number;
  name: string;
  slug: string;
  price: string | number;
  regularPrice?: string | number | null;
  salePrice?: string | number | null;
  onSale?: boolean;
  status: string;
  stock?: number | null;
  productType?: string | null;
  attributes?: unknown;
  images?: { src: string }[];
}

export interface DbPromoRecord {
  id: string;
  code: string;
  description?: string | null;
  discountType: string;
  discountValue: number;
  minOrderAmount: number;
  maxUses?: number | null;
  usedCount: number;
  startDate?: Date | string | null;
  endDate?: Date | string | null;
  isActive: boolean;
}

export interface DbGiftCardRecord {
  id: string;
  code: string;
  initialAmount: number;
  remainingAmount: number;
  isPaid: boolean;
  isActive: boolean;
  expiresAt?: Date | string | null;
}

export interface DbLoyaltyCardRecord {
  id: string;
  points: number;
}

export interface DbTombolaRecord {
  status: string;
  title?: string | null;
  ticketPrice: number;
  totalCases?: number | null;
  totalTickets?: number | null;
  reservedTickets?: unknown;
}

export interface CheckoutRepository {
  findProductsByIds(ids: number[]): Promise<DbProductRecord[]>;
  findProductById(id: number): Promise<DbProductRecord | null>;
  findPackById(id: string): Promise<Pack | null>;
  findPackBySlug(slug: string): Promise<Pack | null>;
  findShippingConfig(): Promise<ShippingConfig>;
  findPromoCode(code: string): Promise<DbPromoRecord | null>;
  findGiftCard(code: string): Promise<DbGiftCardRecord | null>;
  findLoyaltyCard(id: string): Promise<DbLoyaltyCardRecord | null>;
  findActiveTombola(): Promise<DbTombolaRecord | null>;
}

export interface ResolvedCheckoutItem {
  id?: string;
  productId: number;
  name: string;
  slug: string;
  price: string;
  unitPrice: number;
  quantity: number;
  image: string;
  selectedOptions: Record<string, string>;
  isPack?: boolean;
  packId?: string;
  packComponents?: {
    productId: number;
    name: string;
    quantity: number;
    variant: string | null;
    image?: string;
    slug?: string;
  }[];
  isCustomOrder?: boolean;
  isLoyaltyReward?: boolean;
  rewardPointsCost?: number;
  loyaltyCardId?: string;
  isDonation?: boolean;
}

export interface ResolvedCheckoutResult {
  resolvedItems: ResolvedCheckoutItem[];
  checkoutPackIds: string[];
  isPureDonation: boolean;
  shippingMethod: "pickup" | "relay" | "home" | "don_soutien";
  shippingConfig: ShippingConfig;
  normalTotal: number;
  fullCartTotal: number;
  appliedPromo: {
    id: string;
    code: string;
    discountType: "percentage" | "fixed" | "free_shipping";
    discountValue: number;
  } | null;
  discountAmount: number;
  appliedGiftCard: {
    id: string;
    code: string;
    remainingAmount: number;
  } | null;
  giftCardDiscount: number;
  totalDiscountAmount: number;
  isFreeShipping: boolean;
  shippingCost: number;
  finalTotal: number;
}

const MAX_ITEM_QUANTITY = 99;
const COFFEE_DONATION_PRICE = 2.0;
const MIN_FREE_DONATION = 1.0;
const MAX_FREE_DONATION = 500.0;
const ALLOWED_LOYALTY_TIERS = new Set([20, 40, 60, 100]);

const BLIND_BAG_PRICES: Record<number, { size: number; name: string; price: number; slug: string }> = {
  8891: { size: 3, name: "Pochette Surprise Spoolio (3 créations)", price: 10.0, slug: "blind-bag-3-pieces" },
  8894: { size: 6, name: "Pochette Surprise Spoolio (6 créations)", price: 15.0, slug: "blind-bag-6-pieces" },
  8898: { size: 10, name: "Pochette Surprise Spoolio (10 créations)", price: 20.0, slug: "blind-bag-10-pieces" },
};

const CLICKER_SHAPES_PRICES: Record<string, number> = {
  "1 touche": 4.9,
  "2 touches ligne": 6.9,
  "3 touches ligne": 7.9,
  "4 touches carré": 9.9,
  "4 touches ligne": 9.9,
  "4 touches en t": 9.9,
  "7 touches ligne": 14.9,
  "9 touches carré": 16.9,
};

const CLICKER_ATTACHMENTS_PRICES: Record<string, number> = {
  "chaînette à billes inox": 0.5,
  "câble métallique": 0.8,
  "dragonne de poignet souple": 1.5,
  "anneau porte-clés renforcé": 0.5,
  "sans attache (usage bureau)": 0.0,
};

function roundCents(n: number): number {
  return Math.round(n * 100) / 100;
}

function decodeHtml(str: string): string {
  if (!str) return "";
  return String(str)
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#039;/g, "'")
    .replace(/&rsquo;/g, "’")
    .replace(/&lsquo;/g, "‘")
    .replace(/&rdquo;/g, "”")
    .replace(/&ldquo;/g, "“")
    .replace(/&nbsp;/g, " ");
}

function normText(str: string): string {
  return decodeHtml(str).trim().toLowerCase();
}

function parsePositiveNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const num =
    typeof val === "number"
      ? val
      : parseFloat(String(val).trim().replace(",", "."));
  if (!Number.isFinite(num)) return null;
  return roundCents(num);
}

function parseAttributesObject(rawAttrs: unknown): {
  attributes: { name: string; options: string[] }[];
  variationPrices: { combination: Record<string, string>; price?: string | number }[];
} {
  if (!rawAttrs) return { attributes: [], variationPrices: [] };
  let parsed: any = rawAttrs;
  if (typeof rawAttrs === "string") {
    try {
      parsed = JSON.parse(rawAttrs);
    } catch {
      return { attributes: [], variationPrices: [] };
    }
  }
  if (Array.isArray(parsed)) {
    return { attributes: parsed, variationPrices: [] };
  }
  if (parsed && typeof parsed === "object") {
    return {
      attributes: Array.isArray(parsed.attributes) ? parsed.attributes : [],
      variationPrices: Array.isArray(parsed.variationPrices) ? parsed.variationPrices : [],
    };
  }
  return { attributes: [], variationPrices: [] };
}

function validateAndPriceProduct(
  dbProduct: DbProductRecord,
  rawOptions: Record<string, unknown> | undefined
): { unitPrice: number; sanitizedOptions: Record<string, string> } {
  if (dbProduct.status !== "publish") {
    throw new CheckoutValidationError(
      `Le produit "${dbProduct.name}" n'est plus disponible à la vente.`
    );
  }
  if (dbProduct.stock === 0 || dbProduct.stock === -2) {
    throw new CheckoutValidationError(
      `Le produit "${dbProduct.name}" est en rupture de stock.`
    );
  }

  const { attributes: attrsList, variationPrices } = parseAttributesObject(
    dbProduct.attributes
  );
  const waterproofOption = resolveWaterproofOption(dbProduct);

  const sanitizedOptions: Record<string, string> = {};
  const entries =
    rawOptions && typeof rawOptions === "object" && !Array.isArray(rawOptions)
      ? Object.entries(rawOptions).filter(([k]) => !k.startsWith("_"))
      : [];

  // Check if product defines "Nombre de touches" for custom keyboard key texts (Touche #1..#N)
  const nombreTouchesAttr = attrsList.find(
    (a) => normText(a?.name || "") === "nombre de touches"
  );
  let selectedKeyCount = 0;

  // First pass: validate normal attributes and waterproof option
  let waterproofExtra = 0;
  let waterproofMatched = false;

  for (const [rawKey, rawVal] of entries) {
    const key = String(rawKey).trim();
    const val = String(rawVal ?? "").trim();
    if (!key) continue;

    const keyNorm = normText(key);

    // 1. Waterproof option ("Étanchéité" or "Usage fleurs")
    if (keyNorm === "étanchéité" || keyNorm === "etancheite" || keyNorm === "usage fleurs") {
      if (!waterproofOption) {
        throw new CheckoutValidationError(
          `L'option "${key}" n'existe pas pour "${dbProduct.name}".`
        );
      }
      const valNorm = normText(val);
      if (valNorm === normText(waterproofOption.waterproofLabel)) {
        waterproofExtra = waterproofOption.extraPrice;
        sanitizedOptions[key] = waterproofOption.waterproofLabel;
        waterproofMatched = true;
      } else if (valNorm === normText(waterproofOption.standardLabel)) {
        waterproofExtra = 0;
        sanitizedOptions[key] = waterproofOption.standardLabel;
        waterproofMatched = true;
      } else {
        throw new CheckoutValidationError(
          `L'option "${val}" n'est pas valide pour "${dbProduct.name}".`
        );
      }
      continue;
    }

    // Defer custom keyboard key labels ("Touche #N") to second pass
    if (/^touche\s*#\d+$/i.test(key)) {
      continue;
    }

    // 2. Declared product attribute
    const matchedAttr = attrsList.find((a) => normText(a?.name || "") === keyNorm);
    if (!matchedAttr) {
      throw new CheckoutValidationError(
        `L'option "${key}" n'existe pas pour "${dbProduct.name}".`
      );
    }

    const allowedValues = Array.isArray(matchedAttr.options)
      ? matchedAttr.options.map((o) => String(o).trim()).filter(Boolean)
      : [];

    if (allowedValues.length > 0) {
      const matchedVal = allowedValues.find((opt) => normText(opt) === normText(val));
      if (!matchedVal) {
        throw new CheckoutValidationError(
          `La valeur "${val}" n'est pas valide pour l'option "${matchedAttr.name}" de "${dbProduct.name}".`
        );
      }
      sanitizedOptions[decodeHtml(matchedAttr.name)] = decodeHtml(matchedVal);

      if (nombreTouchesAttr && normText(matchedAttr.name) === "nombre de touches") {
        const m = matchedVal.match(/(\d+)/);
        if (m) selectedKeyCount = Math.min(Math.max(parseInt(m[1], 10), 1), 12);
      }
    } else if (val.length > 0) {
      sanitizedOptions[decodeHtml(matchedAttr.name)] = val;
    }
  }

  // Second pass: validate "Touche #N" options if present
  for (const [rawKey, rawVal] of entries) {
    const key = String(rawKey).trim();
    const match = key.match(/^touche\s*#(\d+)$/i);
    if (!match) continue;
    const keyIndex = parseInt(match[1], 10);
    if (selectedKeyCount <= 0 || keyIndex < 1 || keyIndex > selectedKeyCount) {
      throw new CheckoutValidationError(
        `L'option "${key}" n'est pas valide pour "${dbProduct.name}".`
      );
    }
    const val = String(rawVal ?? "").trim();
    if (!val || val.length > 40) {
      throw new CheckoutValidationError(
        `Le texte de "${key}" est invalide pour "${dbProduct.name}".`
      );
    }
    sanitizedOptions[`Touche #${keyIndex}`] = val;
  }

  // Compute authoritative base price from variationPrices or product sale/base price
  let basePrice: number | null = null;

  if (variationPrices.length > 0) {
    const matches = variationPrices.filter((vp) => {
      if (!vp || !vp.combination || typeof vp.combination !== "object") return false;
      return Object.entries(vp.combination).every(([cKey, cVal]) => {
        if (!cVal || String(cVal).trim() === "" || normText(String(cVal)).includes("tous")) {
          return true;
        }
        const decodedKey = normText(cKey);
        const selEntry = Object.entries(sanitizedOptions).find(
          ([sKey]) => normText(sKey) === decodedKey
        );
        if (!selEntry) return false;
        return normText(selEntry[1]) === normText(String(cVal));
      });
    });

    if (matches.length > 0) {
      matches.sort((a, b) => {
        const aSpec = Object.values(a.combination).filter((v) => v && String(v).trim() !== "").length;
        const bSpec = Object.values(b.combination).filter((v) => v && String(v).trim() !== "").length;
        return bSpec - aSpec;
      });
      const candidate = parsePositiveNumber(matches[0]?.price);
      if (candidate !== null && candidate > 0) {
        basePrice = candidate;
      }
    }
  }

  if (basePrice === null) {
    const sale = dbProduct.onSale ? parsePositiveNumber(dbProduct.salePrice) : null;
    const regular = parsePositiveNumber(dbProduct.price);
    basePrice = sale !== null && sale > 0 ? sale : regular;
  }

  if (basePrice === null || basePrice <= 0) {
    throw new CheckoutValidationError(
      `Le prix du produit "${dbProduct.name}" est indisponible.`
    );
  }

  // If waterproof option wasn't specified in selectedOptions, standard (0 € extra) applies
  void waterproofMatched;

  return {
    unitPrice: roundCents(basePrice + waterproofExtra),
    sanitizedOptions,
  };
}

function extractClientDisplayedPrice(rawItem: CheckoutInputItem): number | null {
  const raw =
    rawItem.displayedPrice !== undefined ? rawItem.displayedPrice : rawItem.price;
  if (raw === undefined || raw === null || raw === "") return null;
  const num =
    typeof raw === "number"
      ? raw
      : parseFloat(String(raw).trim().replace(",", "."));
  return Number.isFinite(num) ? roundCents(num) : null;
}

async function runDbCall<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err: any) {
    if (
      err instanceof CheckoutValidationError ||
      err instanceof PriceMismatchError ||
      err instanceof DatabaseUnavailableError
    ) {
      throw err;
    }
    throw new DatabaseUnavailableError(err?.message || String(err));
  }
}

export async function resolveCheckoutOrder(
  input: CheckoutInput,
  repo: CheckoutRepository
): Promise<ResolvedCheckoutResult> {
  const { items, shippingMethod, selectedRelay, promoCode, giftCardCode } = input;

  if (!items || !Array.isArray(items) || items.length === 0) {
    throw new CheckoutValidationError("Le panier est vide.");
  }

  // 1. Validate every item's quantity up-front (strict positive integer)
  const rawItems = items as CheckoutInputItem[];
  for (const rawItem of rawItems) {
    if (!rawItem || typeof rawItem !== "object") {
      throw new CheckoutValidationError("Article invalide dans le panier.");
    }
    const qty = rawItem.quantity;
    if (
      typeof qty !== "number" ||
      !Number.isInteger(qty) ||
      qty < 1 ||
      qty > MAX_ITEM_QUANTITY
    ) {
      throw new CheckoutValidationError(
        `Quantité invalide pour "${rawItem.name || "un article"}".`
      );
    }
  }

  // 2. Load shipping config strictly from DB (throws DatabaseUnavailableError if DB is down)
  const shippingConfig = await runDbCall(() => repo.findShippingConfig());

  // 3. Batch-fetch all direct standard products referenced in the cart
  const standardProductIds: number[] = [];
  for (const rawItem of rawItems) {
    const pid = typeof rawItem.productId === "number" ? rawItem.productId : Number(rawItem.productId);
    const isSpecial =
      Boolean(rawItem.isPack) ||
      Boolean(rawItem.isCustomOrder) ||
      Boolean(rawItem.isLoyaltyReward) ||
      pid <= 0 ||
      Boolean(BLIND_BAG_PRICES[pid]) ||
      pid === 99881 ||
      rawItem.slug === "clicker-mecanique-sur-mesure" ||
      rawItem.slug === "tombola";

    if (!isSpecial && Number.isInteger(pid) && pid > 0) {
      standardProductIds.push(pid);
    }
  }

  const dbProductsMap = new Map<number, DbProductRecord>();
  if (standardProductIds.length > 0) {
    const uniqueIds = Array.from(new Set(standardProductIds));
    const dbProducts = await runDbCall(() => repo.findProductsByIds(uniqueIds));
    for (const p of dbProducts) {
      dbProductsMap.set(p.id, p);
    }
  }

  // 4. Resolve each line item strictly on server
  const resolvedItems: ResolvedCheckoutItem[] = [];
  const checkoutPackIds: string[] = [];
  const priceChanges: PriceChangeItem[] = [];
  const deferredRoundUpItems: { rawItem: CheckoutInputItem; clientDisplayedPrice: number | null }[] = [];
  const loyaltyClaimsByCard = new Map<string, number>();

  for (const rawItem of rawItems) {
    const qty = rawItem.quantity as number;
    const pid = typeof rawItem.productId === "number" ? rawItem.productId : Number(rawItem.productId);
    const clientDisplayed = extractClientDisplayedPrice(rawItem);
    const itemKeyId = rawItem.id !== undefined ? String(rawItem.id) : undefined;

    // A. Custom order (HMAC signed token)
    if (rawItem.isCustomOrder) {
      const verified = verifyCustomOrderToken(String(rawItem.customOrderToken || ""));
      if (!verified) {
        throw new CheckoutValidationError(
          `L'article sur-mesure "${rawItem.name || "sélectionné"}" n'est plus valide.`
        );
      }
      const serverPrice = roundCents(verified.price);
      if (clientDisplayed !== null && Math.abs(clientDisplayed - serverPrice) >= 0.01) {
        priceChanges.push({
          id: itemKeyId,
          productId: Number.isFinite(pid) ? pid : -5000,
          slug: verified.id,
          name: verified.name,
          oldPrice: clientDisplayed.toFixed(2),
          newPrice: serverPrice.toFixed(2),
        });
      }
      resolvedItems.push({
        id: itemKeyId,
        productId: Number.isFinite(pid) ? pid : -5000,
        name: verified.name,
        slug: verified.id,
        price: serverPrice.toFixed(2),
        unitPrice: serverPrice,
        quantity: qty,
        image: "",
        selectedOptions: verified.note ? { "Précision": verified.note } : {},
        isCustomOrder: true,
      });
      continue;
    }

    // B. Loyalty reward (verified strictly against DB LoyaltyCard points!)
    if (rawItem.isLoyaltyReward || (Number.isInteger(pid) && pid <= -9000)) {
      if (qty !== 1) {
        throw new CheckoutValidationError("Une récompense de fidélité ne peut être réclamée qu'en 1 exemplaire.");
      }
      const tier = Number(rawItem.rewardPointsCost);
      const cardId = String(rawItem.loyaltyCardId || "").trim();
      if (!cardId || !ALLOWED_LOYALTY_TIERS.has(tier)) {
        throw new CheckoutValidationError("Récompense de fidélité invalide.");
      }
      const card = await runDbCall(() => repo.findLoyaltyCard(cardId));
      if (!card) {
        throw new CheckoutValidationError("Carte de fidélité introuvable.");
      }
      const prevClaimed = loyaltyClaimsByCard.get(card.id) || 0;
      const nextClaimed = prevClaimed + tier;
      if (card.points < nextClaimed) {
        throw new CheckoutValidationError(
          `Points insuffisants sur ta carte fidélité (${card.points} pts disponibles, ${nextClaimed} pts requis).`
        );
      }
      loyaltyClaimsByCard.set(card.id, nextClaimed);
      resolvedItems.push({
        id: itemKeyId,
        productId: -9900 - tier,
        name: String(rawItem.name || `Cadeau fidélité (${tier} pts)`),
        slug: "cadeau-fidelite",
        price: "0.00",
        unitPrice: 0,
        quantity: 1,
        image: "",
        selectedOptions: {
          "Palier": `${tier} points`,
          "Carte Spoolio": card.id.substring(0, 14),
        },
        isLoyaltyReward: true,
        rewardPointsCost: tier,
        loyaltyCardId: card.id,
      });
      continue;
    }

    // C. Donations (-1 roundup, -2 coffee, -3 free donation)
    if (pid === -1) {
      if (qty !== 1) {
        throw new CheckoutValidationError("L'arrondi solidaire ne peut être ajouté qu'une seule fois.");
      }
      deferredRoundUpItems.push({ rawItem, clientDisplayedPrice: clientDisplayed });
      continue;
    }

    if (pid === -2) {
      const serverPrice = COFFEE_DONATION_PRICE;
      if (clientDisplayed !== null && Math.abs(clientDisplayed - serverPrice) >= 0.01) {
        priceChanges.push({
          id: itemKeyId,
          productId: -2,
          slug: "donation-coffee",
          name: "Un café pour l'atelier",
          oldPrice: clientDisplayed.toFixed(2),
          newPrice: serverPrice.toFixed(2),
        });
      }
      resolvedItems.push({
        id: itemKeyId,
        productId: -2,
        name: "Un café pour l'atelier",
        slug: "donation-coffee",
        price: serverPrice.toFixed(2),
        unitPrice: serverPrice,
        quantity: qty,
        image: "",
        selectedOptions: {},
        isDonation: true,
      });
      continue;
    }

    if (pid === -3) {
      if (qty !== 1) {
        throw new CheckoutValidationError("Quantité invalide pour un don de soutien.");
      }
      const rawDonation =
        rawItem.donationAmount !== undefined
          ? parsePositiveNumber(rawItem.donationAmount)
          : clientDisplayed;
      if (
        rawDonation === null ||
        rawDonation < MIN_FREE_DONATION ||
        rawDonation > MAX_FREE_DONATION
      ) {
        throw new CheckoutValidationError(
          `Le montant du don doit être compris entre ${MIN_FREE_DONATION} € et ${MAX_FREE_DONATION} €.`
        );
      }
      resolvedItems.push({
        id: itemKeyId,
        productId: -3,
        name: "Don de soutien",
        slug: "don-soutien",
        price: rawDonation.toFixed(2),
        unitPrice: rawDonation,
        quantity: 1,
        image: "",
        selectedOptions: {},
        isDonation: true,
      });
      continue;
    }

    // D. Packs (strict DB-only — NO packs.json fallback!)
    if (rawItem.isPack) {
      const rawPackId = rawItem.packId ? String(rawItem.packId).trim() : "";

      if (rawPackId.startsWith("varpack-")) {
        const prodId = parseInt(rawPackId.replace("varpack-", ""), 10);
        if (!Number.isInteger(prodId) || prodId <= 0) {
          throw new CheckoutValidationError("Identifiant de pack invalide.");
        }
        const dbProd = await runDbCall(() => repo.findProductById(prodId));
        if (!dbProd || dbProd.status !== "publish") {
          throw new CheckoutValidationError(
            `Le pack "${rawItem.name || "sélectionné"}" n'est plus disponible.`
          );
        }
        const vPack = resolveVariationsPack(dbProd);
        if (!vPack || !vPack.isAvailable) {
          throw new CheckoutValidationError(
            `Le pack "${rawItem.name || "sélectionné"}" n'est plus disponible.`
          );
        }
        if (typeof dbProd.stock === "number" && dbProd.stock > 0 && qty > dbProd.stock) {
          throw new CheckoutValidationError(
            `Stock insuffisant pour le pack "${vPack.name}".`
          );
        }
        const serverPrice = roundCents(vPack.price);
        if (clientDisplayed !== null && Math.abs(clientDisplayed - serverPrice) >= 0.01) {
          priceChanges.push({
            id: itemKeyId,
            productId: -3000 - vPack.productId,
            slug: vPack.slug,
            name: vPack.name,
            oldPrice: clientDisplayed.toFixed(2),
            newPrice: serverPrice.toFixed(2),
          });
        }
        checkoutPackIds.push(vPack.packId);
        resolvedItems.push({
          id: itemKeyId,
          productId: -3000 - vPack.productId,
          name: vPack.name,
          slug: vPack.slug,
          price: serverPrice.toFixed(2),
          unitPrice: serverPrice,
          quantity: qty,
          image: vPack.image || "",
          selectedOptions: {},
          isPack: true,
          packId: vPack.packId,
          packComponents: vPack.packComponents,
        });
        continue;
      }

      // Standalone multi-product pack from Supabase DB strictly
      const pack = await runDbCall(async () => {
        if (rawPackId) {
          const byId = await repo.findPackById(rawPackId);
          if (byId) return byId;
        }
        if (rawItem.slug) {
          return repo.findPackBySlug(String(rawItem.slug));
        }
        return null;
      });

      if (!pack || pack.status !== "active") {
        throw new CheckoutValidationError(
          `Le pack "${rawItem.name || "sélectionné"}" n'est plus disponible.`
        );
      }

      // Verify all pack component products exist, are published, and have stock in DB
      const compIds = Array.from(
        new Set(
          (pack.items || [])
            .map((it) => it.productId)
            .filter((id) => Number.isInteger(id) && id > 0)
        )
      );
      const compProducts =
        compIds.length > 0
          ? await runDbCall(() => repo.findProductsByIds(compIds))
          : [];
      const compMap = new Map(compProducts.map((p) => [p.id, p]));

      const resolvedComponents = (pack.items || []).map((it) => {
        const compProd = compMap.get(it.productId);
        if (!compProd || compProd.status !== "publish") {
          throw new CheckoutValidationError(
            `Un élément du pack "${pack.name}" n'est plus disponible.`
          );
        }
        const neededQty = (it.quantity || 1) * qty;
        if (
          compProd.stock === 0 ||
          compProd.stock === -2 ||
          (typeof compProd.stock === "number" && compProd.stock > 0 && compProd.stock < neededQty)
        ) {
          throw new CheckoutValidationError(
            `Le produit "${compProd.name}" du pack "${pack.name}" est en rupture de stock.`
          );
        }
        return {
          productId: it.productId,
          name: compProd.name,
          quantity: it.quantity || 1,
          variant: it.variant || null,
          image: compProd.images?.[0]?.src,
          slug: compProd.slug,
        };
      });

      const serverPrice = roundCents(pack.price);
      if (clientDisplayed !== null && Math.abs(clientDisplayed - serverPrice) >= 0.01) {
        priceChanges.push({
          id: itemKeyId,
          productId: Number.isFinite(pid) ? pid : -2000,
          slug: pack.slug,
          name: pack.name,
          oldPrice: clientDisplayed.toFixed(2),
          newPrice: serverPrice.toFixed(2),
        });
      }

      checkoutPackIds.push(pack.id);
      resolvedItems.push({
        id: itemKeyId,
        productId: Number.isFinite(pid) ? pid : -2000,
        name: pack.name,
        slug: pack.slug,
        price: serverPrice.toFixed(2),
        unitPrice: serverPrice,
        quantity: qty,
        image: pack.image || "",
        selectedOptions: {},
        isPack: true,
        packId: pack.id,
        packComponents: resolvedComponents,
      });
      continue;
    }

    // E. Blind Bags (canonical server prices)
    if (BLIND_BAG_PRICES[pid]) {
      const cfg = BLIND_BAG_PRICES[pid];
      const serverPrice = cfg.price;
      if (clientDisplayed !== null && Math.abs(clientDisplayed - serverPrice) >= 0.01) {
        priceChanges.push({
          id: itemKeyId,
          productId: pid,
          slug: cfg.slug,
          name: cfg.name,
          oldPrice: clientDisplayed.toFixed(2),
          newPrice: serverPrice.toFixed(2),
        });
      }
      const cleanOpts: Record<string, string> = {};
      if (rawItem.selectedOptions && typeof rawItem.selectedOptions === "object") {
        if (rawItem.selectedOptions["Édition"]) {
          cleanOpts["Édition"] = String(rawItem.selectedOptions["Édition"]).slice(0, 80);
        }
        if (rawItem.selectedOptions["Composition"]) {
          cleanOpts["Composition"] = String(rawItem.selectedOptions["Composition"]).slice(0, 160);
        }
      }
      resolvedItems.push({
        id: itemKeyId,
        productId: pid,
        name: cfg.name,
        slug: cfg.slug,
        price: serverPrice.toFixed(2),
        unitPrice: serverPrice,
        quantity: qty,
        image: "",
        selectedOptions: cleanOpts,
      });
      continue;
    }

    // F. Clicker Mécanique Sur-Mesure (canonical server prices)
    if (pid === 99881 || rawItem.slug === "clicker-mecanique-sur-mesure") {
      const opts = rawItem.selectedOptions || {};
      const shapeName = String(opts["Forme"] || "").trim();
      const attachmentName = String(opts["Attache"] || "").trim();
      const shapePrice = CLICKER_SHAPES_PRICES[normText(shapeName)];
      const attachmentPrice = CLICKER_ATTACHMENTS_PRICES[normText(attachmentName)];
      if (shapePrice === undefined || attachmentPrice === undefined) {
        throw new CheckoutValidationError(
          "Configuration de clicker sur-mesure invalide."
        );
      }
      const serverPrice = roundCents(shapePrice + attachmentPrice);
      if (clientDisplayed !== null && Math.abs(clientDisplayed - serverPrice) >= 0.01) {
        priceChanges.push({
          id: itemKeyId,
          productId: 99881,
          slug: "clicker-mecanique-sur-mesure",
          name: `Clicker Mécanique Sur-Mesure (${shapeName})`,
          oldPrice: clientDisplayed.toFixed(2),
          newPrice: serverPrice.toFixed(2),
        });
      }
      const cleanOpts: Record<string, string> = {};
      for (const allowedKey of ["Forme", "Couleur Boîtier", "Switchs", "Touches", "Attache"]) {
        if (opts[allowedKey]) {
          cleanOpts[allowedKey] = String(opts[allowedKey]).trim().slice(0, 200);
        }
      }
      resolvedItems.push({
        id: itemKeyId,
        productId: 99881,
        name: `Clicker Mécanique Sur-Mesure (${shapeName})`,
        slug: "clicker-mecanique-sur-mesure",
        price: serverPrice.toFixed(2),
        unitPrice: serverPrice,
        quantity: qty,
        image: "",
        selectedOptions: cleanOpts,
      });
      continue;
    }

    // G. Tombola tickets (verified strictly from DB)
    if (rawItem.slug === "tombola" || (Number.isInteger(pid) && pid <= -400 && pid > -9000)) {
      if (qty !== 1) {
        throw new CheckoutValidationError("Un ticket de tombola ne peut être pris qu'en 1 exemplaire.");
      }
      const ticketNum = -400 - pid;
      const tombola = await runDbCall(() => repo.findActiveTombola());
      if (!tombola || tombola.status !== "active") {
        throw new CheckoutValidationError("La tombola n'est plus active.");
      }
      const maxTickets = tombola.totalCases || tombola.totalTickets || 40;
      if (!Number.isInteger(ticketNum) || ticketNum < 1 || ticketNum > maxTickets) {
        throw new CheckoutValidationError("Numéro de case tombola invalide.");
      }
      const reserved: number[] = Array.isArray(tombola.reservedTickets)
        ? tombola.reservedTickets.map(Number)
        : typeof tombola.reservedTickets === "string"
          ? JSON.parse(tombola.reservedTickets || "[]").map(Number)
          : [];
      if (reserved.includes(ticketNum)) {
        throw new CheckoutValidationError(`La case #${ticketNum} de la tombola est déjà prise.`);
      }
      const serverPrice = roundCents(tombola.ticketPrice);
      if (clientDisplayed !== null && Math.abs(clientDisplayed - serverPrice) >= 0.01) {
        priceChanges.push({
          id: itemKeyId,
          productId: pid,
          slug: "tombola",
          name: `Ticket Tombola Spoolio - Case #${ticketNum}`,
          oldPrice: clientDisplayed.toFixed(2),
          newPrice: serverPrice.toFixed(2),
        });
      }
      resolvedItems.push({
        id: itemKeyId,
        productId: pid,
        name: `Ticket Tombola Spoolio - Case #${ticketNum}`,
        slug: "tombola",
        price: serverPrice.toFixed(2),
        unitPrice: serverPrice,
        quantity: 1,
        image: "",
        selectedOptions: {
          "Case": `#${ticketNum}`,
          "Prix ticket": `${serverPrice.toFixed(2)}€`,
        },
      });
      continue;
    }

    // H. Standard / variable catalog product from DB
    if (!Number.isInteger(pid) || pid <= 0) {
      throw new CheckoutValidationError(
        `Article inconnu ou non autorisé : "${rawItem.name || "inconnu"}".`
      );
    }

    const dbProduct = dbProductsMap.get(pid);
    if (!dbProduct) {
      throw new CheckoutValidationError(
        `Le produit "${rawItem.name || `#${pid}`}" n'existe plus dans la boutique.`
      );
    }

    if (typeof dbProduct.stock === "number" && dbProduct.stock > 0 && qty > dbProduct.stock) {
      throw new CheckoutValidationError(
        `Stock insuffisant pour "${dbProduct.name}" (${dbProduct.stock} disponible${dbProduct.stock > 1 ? "s" : ""}).`
      );
    }

    const { unitPrice, sanitizedOptions } = validateAndPriceProduct(
      dbProduct,
      rawItem.selectedOptions
    );

    if (clientDisplayed !== null && Math.abs(clientDisplayed - unitPrice) >= 0.01) {
      priceChanges.push({
        id: itemKeyId,
        productId: dbProduct.id,
        slug: dbProduct.slug,
        name: dbProduct.name,
        oldPrice: clientDisplayed.toFixed(2),
        newPrice: unitPrice.toFixed(2),
      });
    }

    resolvedItems.push({
      id: itemKeyId,
      productId: dbProduct.id,
      name: dbProduct.name,
      slug: dbProduct.slug,
      price: unitPrice.toFixed(2),
      unitPrice,
      quantity: qty,
      image: dbProduct.images?.[0]?.src || "",
      selectedOptions: sanitizedOptions,
    });
  }

  // 5. Compute normalTotal from authoritative server prices BEFORE resolving deferred roundup donation
  const normalTotal = roundCents(
    resolvedItems
      .filter((item) => !item.isDonation && !item.isLoyaltyReward)
      .reduce((acc, item) => acc + item.unitPrice * item.quantity, 0)
  );

  for (const { rawItem, clientDisplayedPrice } of deferredRoundUpItems) {
    if (normalTotal <= 0) {
      throw new CheckoutValidationError("L'arrondi solidaire nécessite au moins un article payant.");
    }
    const diff = roundCents(Math.ceil(normalTotal) - normalTotal);
    const serverRoundUp = diff === 0 ? 1.0 : diff;
    if (
      clientDisplayedPrice !== null &&
      Math.abs(clientDisplayedPrice - serverRoundUp) >= 0.01
    ) {
      priceChanges.push({
        id: rawItem.id !== undefined ? String(rawItem.id) : undefined,
        productId: -1,
        slug: "donation-roundup",
        name: "Arrondi Solidaire",
        oldPrice: clientDisplayedPrice.toFixed(2),
        newPrice: serverRoundUp.toFixed(2),
      });
    }
    resolvedItems.push({
      id: rawItem.id !== undefined ? String(rawItem.id) : undefined,
      productId: -1,
      name: "Arrondi Solidaire",
      slug: "donation-roundup",
      price: serverRoundUp.toFixed(2),
      unitPrice: serverRoundUp,
      quantity: 1,
      image: "",
      selectedOptions: {},
      isDonation: true,
    });
  }

  // 6. If ANY item price changed compared to what the client had, stop payment & ask client to update cart!
  if (priceChanges.length > 0) {
    throw new PriceMismatchError(priceChanges);
  }

  // 7. Pure donation check (strictly based on server-verified isDonation flags — NEVER item.id!)
  const isPureDonation =
    resolvedItems.length > 0 && resolvedItems.every((item) => Boolean(item.isDonation));

  // 8. Validate shipping method & Advent calendar rule
  const hasAdventCalendar = resolvedItems.some(
    (item) =>
      item.slug === "calendrier-avent" ||
      item.productId === 202612 ||
      normText(item.name).includes("calendrier de l'avent") ||
      normText(item.name).includes("calendrier de l’avent")
  );

  let validatedShippingMethod: "pickup" | "relay" | "home" | "don_soutien";
  if (isPureDonation) {
    validatedShippingMethod = "don_soutien";
  } else {
    if (
      shippingMethod !== "pickup" &&
      shippingMethod !== "relay" &&
      shippingMethod !== "home"
    ) {
      throw new CheckoutValidationError("Mode de livraison invalide.");
    }
    if (hasAdventCalendar && shippingMethod !== "pickup") {
      throw new CheckoutValidationError(
        "Le Calendrier de l'Avent est uniquement disponible en retrait à l'atelier à Comines."
      );
    }
    if (shippingMethod === "relay" && (!selectedRelay || !selectedRelay.id)) {
      throw new CheckoutValidationError("Choisis un point relais pour recevoir ton colis.");
    }
    validatedShippingMethod = shippingMethod;
  }

  const fullCartTotal = roundCents(
    resolvedItems.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0)
  );

  // 9. Validate promo code strictly from DB (NO promo_codes.json fallback!)
  let appliedPromo: ResolvedCheckoutResult["appliedPromo"] = null;
  let discountAmount = 0;

  if (promoCode && typeof promoCode === "string" && promoCode.trim().length > 0) {
    const cleanCode = promoCode.trim().toUpperCase();
    const dbPromo = await runDbCall(() => repo.findPromoCode(cleanCode));
    if (!dbPromo) {
      throw new CheckoutValidationError("Code promo inexistant ou erroné.");
    }
    if (!dbPromo.isActive) {
      throw new CheckoutValidationError("Ce code promo n'est plus actif.");
    }
    const now = new Date();
    if (dbPromo.startDate && new Date(dbPromo.startDate) > now) {
      throw new CheckoutValidationError("Ce code promo n'est pas encore disponible.");
    }
    if (dbPromo.endDate && new Date(dbPromo.endDate) < now) {
      throw new CheckoutValidationError("Ce code promo a expiré.");
    }
    if (dbPromo.maxUses && dbPromo.usedCount >= dbPromo.maxUses) {
      throw new CheckoutValidationError(
        "Ce code promo a atteint sa limite maximale d'utilisations."
      );
    }
    if (dbPromo.minOrderAmount > 0 && normalTotal < dbPromo.minOrderAmount) {
      throw new CheckoutValidationError(
        `Ce code nécessite un montant minimum de ${dbPromo.minOrderAmount.toFixed(2)} € (actuel : ${normalTotal.toFixed(2)} €).`
      );
    }

    const dType = dbPromo.discountType as "percentage" | "fixed" | "free_shipping";
    if (dType === "percentage") {
      discountAmount = Math.min(
        normalTotal,
        roundCents((normalTotal * dbPromo.discountValue) / 100)
      );
    } else if (dType === "fixed") {
      discountAmount = Math.min(normalTotal, roundCents(dbPromo.discountValue));
    } else if (dType === "free_shipping") {
      discountAmount = 0;
    }

    appliedPromo = {
      id: dbPromo.id,
      code: dbPromo.code,
      discountType: dType,
      discountValue: dbPromo.discountValue,
    };
  }

  // 10. Recalculate shipping cost & free shipping threshold strictly on server
  const netNormalTotal = Math.max(0, roundCents(normalTotal - discountAmount));
  const isFreeShippingByAmount =
    netNormalTotal >= shippingConfig.freeShippingThreshold;
  const isFreeShippingByPromo =
    appliedPromo?.discountType === "free_shipping" &&
    shippingConfig.enablePromoFreeShipping;
  const isFreeShipping = isPureDonation || isFreeShippingByAmount || isFreeShippingByPromo;

  let shippingCost = 0;
  if (isPureDonation) {
    shippingCost = 0;
  } else if (validatedShippingMethod === "pickup") {
    shippingCost = roundCents(shippingConfig.pickupShippingCost || 0);
  } else if (isFreeShipping) {
    shippingCost = 0;
  } else if (validatedShippingMethod === "relay") {
    shippingCost = roundCents(shippingConfig.relayShippingCost);
  } else {
    shippingCost = roundCents(shippingConfig.homeShippingCost);
  }

  // 11. Validate gift card strictly from DB (NO gift_cards.json fallback!)
  let appliedGiftCard: ResolvedCheckoutResult["appliedGiftCard"] = null;
  let giftCardDiscount = 0;

  const totalBeforeGiftCard = Math.max(
    0,
    roundCents(fullCartTotal - discountAmount + shippingCost)
  );

  if (giftCardCode && typeof giftCardCode === "string" && giftCardCode.trim().length > 0) {
    const cleanGc = giftCardCode.trim().toUpperCase();
    const dbGc = await runDbCall(() => repo.findGiftCard(cleanGc));
    if (!dbGc) {
      throw new CheckoutValidationError("Code de carte cadeau introuvable.");
    }
    if (!dbGc.isPaid) {
      throw new CheckoutValidationError("Cette carte cadeau n'est pas encore activée.");
    }
    if (!dbGc.isActive) {
      throw new CheckoutValidationError("Cette carte cadeau a été désactivée.");
    }
    if (dbGc.expiresAt && new Date(dbGc.expiresAt) < new Date()) {
      throw new CheckoutValidationError("Cette carte cadeau est expirée.");
    }
    if (dbGc.remainingAmount <= 0) {
      throw new CheckoutValidationError("Le solde de cette carte cadeau est de 0,00 €.");
    }
    giftCardDiscount = roundCents(Math.min(dbGc.remainingAmount, totalBeforeGiftCard));
    appliedGiftCard = {
      id: dbGc.id,
      code: dbGc.code,
      remainingAmount: roundCents(dbGc.remainingAmount),
    };
  }

  const totalDiscountAmount = roundCents(discountAmount + giftCardDiscount);
  const finalTotal = Math.max(0, roundCents(totalBeforeGiftCard - giftCardDiscount));

  return {
    resolvedItems,
    checkoutPackIds,
    isPureDonation,
    shippingMethod: validatedShippingMethod,
    shippingConfig,
    normalTotal,
    fullCartTotal,
    appliedPromo,
    discountAmount,
    appliedGiftCard,
    giftCardDiscount,
    totalDiscountAmount,
    isFreeShipping,
    shippingCost,
    finalTotal,
  };
}

export function parseShippingConfigFromPageContent(content: string | null | undefined): ShippingConfig {
  if (!content) return DEFAULT_SHIPPING_CONFIG;
  const parsed = JSON.parse(content);
  return {
    freeShippingThreshold:
      typeof parsed.freeShippingThreshold === "number"
        ? parsed.freeShippingThreshold
        : DEFAULT_SHIPPING_CONFIG.freeShippingThreshold,
    relayShippingCost:
      typeof parsed.relayShippingCost === "number"
        ? parsed.relayShippingCost
        : DEFAULT_SHIPPING_CONFIG.relayShippingCost,
    homeShippingCost:
      typeof parsed.homeShippingCost === "number"
        ? parsed.homeShippingCost
        : DEFAULT_SHIPPING_CONFIG.homeShippingCost,
    pickupShippingCost:
      typeof parsed.pickupShippingCost === "number"
        ? parsed.pickupShippingCost
        : DEFAULT_SHIPPING_CONFIG.pickupShippingCost,
    enablePromoFreeShipping:
      typeof parsed.enablePromoFreeShipping === "boolean"
        ? parsed.enablePromoFreeShipping
        : DEFAULT_SHIPPING_CONFIG.enablePromoFreeShipping,
    shippingNotice: parsed.shippingNotice || DEFAULT_SHIPPING_CONFIG.shippingNotice,
  };
}
