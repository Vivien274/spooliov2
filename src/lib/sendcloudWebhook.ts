import crypto from "crypto";

export type MappedOrderStatus = "expedie" | "livre" | null;

// Statuts Sendcloud standards :
// - 11 = Delivered (livré au client / retiré en point relais)
// - 1 / 12 / 999 / 1000 = Announced / Being announced / No label / Ready to send (pas encore expédié)
const DELIVERED_STATUS_IDS = new Set([11]);

const SHIPPED_STATUS_IDS = new Set([
  3, // En route to sorting center
  4, // Delivery delayed
  5, // Sorted
  7, // Being sorted
  8, // Delivery attempt failed
  13, // Driver en route
  14, // Collected by carrier / Handed to carrier
  15, // Parcel picked up
  22, // En route
  91, // Parcel en route
  92, // Driver en route
  93, // Collected by carrier
  94, // At sorting center
  62990, // At service point (disponible en point relais)
]);

const PRE_SHIPMENT_STATUS_IDS = new Set([
  1, // Announced
  12, // Being announced
  999, // No label
  1000, // Ready to send
  2000, // Cancelled
]);

/**
 * Vérifie la signature HMAC-SHA256 envoyée par Sendcloud dans l'en-tête `Sendcloud-Signature`.
 */
export function verifySendcloudSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
): boolean {
  if (!secret || !signatureHeader) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");

  const provided = signatureHeader.trim().toLowerCase();
  if (provided.length !== expected.length) return false;

  try {
    return crypto.timingSafeEqual(
      Buffer.from(provided, "utf8"),
      Buffer.from(expected, "utf8")
    );
  } catch {
    return false;
  }
}

/**
 * Mappe un statut Sendcloud (id + message) vers un statut de commande Spoolio.
 * Retourne null si le colis n'est pas encore pris en charge ou si le statut est ignoré.
 */
export function mapSendcloudStatusToOrderStatus(
  statusId: number | null | undefined,
  statusMessage: string | null | undefined
): MappedOrderStatus {
  const msg = String(statusMessage || "").trim().toLowerCase();

  // Ne jamais marquer comme livré un colis simplement arrivé en point relais (en attente de retrait)
  const isAtServicePoint =
    statusId === 62990 ||
    /service point|pickup point|point relais|parcel shop|awaiting pickup|ready for pickup|disponible au point/i.test(
      msg
    );

  if (typeof statusId === "number" && DELIVERED_STATUS_IDS.has(statusId)) {
    return "livre";
  }

  if (
    !isAtServicePoint &&
    /(^|\b)(delivered|delivered to|livré|livrée|collected by customer|picked up by recipient|retiré)(\b|$)/i.test(
      msg
    )
  ) {
    return "livre";
  }

  if (typeof statusId === "number" && PRE_SHIPMENT_STATUS_IDS.has(statusId)) {
    return null;
  }

  if (
    /ready to send|being announced|^announced$|no label|cancel+ed|deleted|annulé/i.test(
      msg
    )
  ) {
    return null;
  }

  if (typeof statusId === "number" && SHIPPED_STATUS_IDS.has(statusId)) {
    return "expedie";
  }

  if (
    isAtServicePoint ||
    /en route|in transit|transit|sorting|sorted|handed|dropped|accepted|picked up|collected|pris en charge|déposé|acheminement|out for delivery|delivery attempt|delayed|shipped|expédié/i.test(
      msg
    )
  ) {
    return "expedie";
  }

  return null;
}

const STATUS_RANK: Record<string, number> = {
  attente_impression: 0,
  impression: 1,
  emballe: 2,
  expedie: 3,
  livre: 4,
};

/**
 * Empêche toute régression de statut (ex: ne jamais repasser une commande "livre" en "expedie").
 */
export function shouldAdvanceOrderStatus(
  currentStatus: string | null | undefined,
  nextStatus: MappedOrderStatus
): boolean {
  if (!nextStatus) return false;
  const currentRank = STATUS_RANK[String(currentStatus || "")] ?? 0;
  const nextRank = STATUS_RANK[nextStatus] ?? 0;
  return nextRank > currentRank;
}
