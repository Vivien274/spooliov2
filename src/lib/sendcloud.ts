/**
 * Sendcloud API v2 Client Helper
 * Real integration for automated Mondial Relay, Colissimo & international shipping labels.
 */

const SENDCLOUD_API_BASE = "https://panel.sendcloud.sc/api/v2";
const SENDCLOUD_SP_BASE = "https://servicepoints.sendcloud.sc/api/v2";

export interface SendcloudShippingMethod {
  id: number;
  name: string;
  carrier: string;
  minWeight: number;
  maxWeight: number;
  servicePointInput: "none" | "required" | "optional" | string;
  price: number | null;
  countryIso: string;
}

export interface SendcloudServicePoint {
  id: number;
  code: string;
  name: string;
  street: string;
  houseNumber: string;
  postalCode: string;
  city: string;
  country: string;
  carrier: string;
}

export interface ParsedRecipientAddress {
  name: string;
  email: string;
  phone: string;
  street: string;
  houseNumber: string;
  address2: string;
  postalCode: string;
  city: string;
  country: string; // ISO-2: FR, BE, DK...
}

export function isSendcloudConfigured(): boolean {
  return Boolean(
    process.env.SENDCLOUD_PUBLIC_KEY?.trim() &&
      process.env.SENDCLOUD_SECRET_KEY?.trim()
  );
}

function getAuthHeader(): string {
  const pub = process.env.SENDCLOUD_PUBLIC_KEY?.trim() || "";
  const sec = process.env.SENDCLOUD_SECRET_KEY?.trim() || "";
  if (!pub || !sec) {
    throw new Error(
      "Clés API Sendcloud manquantes (SENDCLOUD_PUBLIC_KEY / SENDCLOUD_SECRET_KEY)."
    );
  }
  return `Basic ${Buffer.from(`${pub}:${sec}`).toString("base64")}`;
}

// Simple in-memory caches
let cachedSenderAddressId: { id: number; ts: number } | null = null;
const methodsCache = new Map<string, { methods: SendcloudShippingMethod[]; ts: number }>();
const CACHE_TTL_MS = 15 * 60 * 1000;

export async function getSendcloudSenderAddressId(): Promise<number | null> {
  if (cachedSenderAddressId && Date.now() - cachedSenderAddressId.ts < CACHE_TTL_MS) {
    return cachedSenderAddressId.id;
  }
  const res = await fetch(`${SENDCLOUD_API_BASE}/user/addresses/sender`, {
    headers: { Authorization: getAuthHeader() },
    cache: "no-store",
  });
  if (!res.ok) {
    return null;
  }
  const data = await res.json();
  const first = Array.isArray(data?.sender_addresses) ? data.sender_addresses[0] : null;
  if (first?.id) {
    cachedSenderAddressId = { id: Number(first.id), ts: Date.now() };
    return cachedSenderAddressId.id;
  }
  return null;
}

export async function getSendcloudShippingMethods(params: {
  toCountry: string;
  weightKg: number;
  isServicePoint: boolean;
  isLocker?: boolean;
  senderAddressId?: number | null;
}): Promise<{
  methods: SendcloudShippingMethod[];
  recommendedMethodId: number | null;
}> {
  const country = (params.toCountry || "FR").toUpperCase();
  const senderId = params.senderAddressId ?? (await getSendcloudSenderAddressId());
  const cacheKey = `${senderId || "default"}:${country}`;

  let allForCountry: SendcloudShippingMethod[] = [];
  const cached = methodsCache.get(cacheKey);

  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    allForCountry = cached.methods;
  } else {
    const url = new URL(`${SENDCLOUD_API_BASE}/shipping_methods`);
    if (senderId) url.searchParams.set("sender_address", String(senderId));
    url.searchParams.set("to_country", country);

    const res = await fetch(url.toString(), {
      headers: { Authorization: getAuthHeader() },
      cache: "no-store",
    });

    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`Sendcloud shipping_methods HTTP ${res.status}: ${txt.slice(0, 200)}`);
    }

    const data = await res.json();
    const rawList = Array.isArray(data?.shipping_methods) ? data.shipping_methods : [];
    allForCountry = rawList
      .filter((m: any) => m.carrier !== "test_carrier" && m.carrier !== "sendcloud")
      .map((m: any) => {
        const cEntry = Array.isArray(m.countries)
          ? m.countries.find((c: any) => String(c.iso_2).toUpperCase() === country)
          : null;
        return {
          id: Number(m.id),
          name: String(m.name || ""),
          carrier: String(m.carrier || ""),
          minWeight: parseFloat(m.min_weight) || 0,
          maxWeight: parseFloat(m.max_weight) || 30,
          servicePointInput: String(m.service_point_input || "none"),
          price: cEntry && cEntry.price !== undefined ? parseFloat(cEntry.price) : null,
          countryIso: country,
        };
      });

    methodsCache.set(cacheKey, { methods: allForCountry, ts: Date.now() });
  }

  const w = Math.max(0.05, Number(params.weightKg) || 0.25);

  const filtered = allForCountry
    .filter((m) => {
      const weightOk = w >= m.minWeight - 0.001 && w <= m.maxWeight + 0.001;
      if (!weightOk) return false;
      if (params.isServicePoint) {
        return m.servicePointInput === "required";
      }
      return m.servicePointInput === "none";
    })
    .filter((m) => !m.name.toLowerCase().includes(" qr "))
    .sort((a, b) => {
      const pa = a.price ?? 9999;
      const pb = b.price ?? 9999;
      return pa - pb;
    });

  // Pick smart default
  let recommended: SendcloudShippingMethod | undefined;
  if (params.isServicePoint) {
    if (params.isLocker) {
      recommended = filtered.find(
        (m) =>
          m.carrier === "mondial_relay" &&
          m.name.toLowerCase().includes("locker") &&
          !m.name.toLowerCase().includes("qr")
      );
    }
    if (!recommended) {
      recommended = filtered.find(
        (m) =>
          m.carrier === "mondial_relay" &&
          m.name.toLowerCase().includes("point relais") &&
          !m.name.toLowerCase().includes("qr")
      );
    }
    if (!recommended) {
      recommended = filtered.find((m) => m.carrier === "mondial_relay") || filtered[0];
    }
  } else {
    // Home delivery: prefer Colissimo Home (without signature) if available, else cheapest
    recommended =
      filtered.find(
        (m) =>
          m.carrier === "colissimo" &&
          m.name.toLowerCase().includes("home") &&
          !m.name.toLowerCase().includes("signature")
      ) || filtered[0];
  }

  return {
    methods: filtered.slice(0, 30),
    recommendedMethodId: recommended ? recommended.id : null,
  };
}

function normalizeStr(s: string): string {
  return (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export async function findSendcloudServicePoint(params: {
  country: string;
  postalCode: string;
  relayCode?: string | null;
  relayName?: string | null;
}): Promise<SendcloudServicePoint | null> {
  const country = (params.country || "FR").toUpperCase();
  const postalCode = (params.postalCode || "").trim();
  if (!postalCode) return null;

  const url = new URL(`${SENDCLOUD_SP_BASE}/service-points/`);
  url.searchParams.set("country", country);
  url.searchParams.set("postal_code", postalCode);
  url.searchParams.set("carrier", "mondial_relay");
  url.searchParams.set("radius", "15000");

  const res = await fetch(url.toString(), {
    headers: { Authorization: getAuthHeader() },
    cache: "no-store",
  });

  if (!res.ok) return null;
  const list = await res.json();
  if (!Array.isArray(list) || list.length === 0) return null;

  const rawCodeDigits = (params.relayCode || "").replace(/\D/g, "").replace(/^0+/, "");
  const normTargetName = normalizeStr(params.relayName || "");

  // 1. Exact numeric code match (e.g. MR-021866 -> 21866 matches FR021866 / FR21866)
  let match = rawCodeDigits
    ? list.find((sp: any) => {
        const spDigits = String(sp.code || "").replace(/\D/g, "").replace(/^0+/, "");
        return spDigits && spDigits === rawCodeDigits;
      })
    : null;

  // 2. Exact normalized name match
  if (!match && normTargetName) {
    match = list.find((sp: any) => normalizeStr(sp.name || "") === normTargetName);
  }

  // 3. Partial name overlap match
  if (!match && normTargetName) {
    const tokens = normTargetName.split(" ").filter((t) => t.length >= 3);
    let bestScore = 0;
    for (const sp of list) {
      const spNorm = normalizeStr(`${sp.name || ""} ${sp.street || ""}`);
      const score = tokens.filter((t) => spNorm.includes(t)).length;
      if (score > bestScore) {
        bestScore = score;
        match = sp;
      }
    }
    if (bestScore === 0) match = null;
  }

  // 4. Fallback to closest point in that postal code
  if (!match) {
    match = list[0];
  }

  return match
    ? {
        id: Number(match.id),
        code: String(match.code || ""),
        name: String(match.name || ""),
        street: String(match.street || ""),
        houseNumber: String(match.house_number || ""),
        postalCode: String(match.postal_code || ""),
        city: String(match.city || ""),
        country: String(match.country || country),
        carrier: String(match.carrier || "mondial_relay"),
      }
    : null;
}

export function parseOrderRecipientAddress(order: {
  customerName?: string | null;
  email?: string | null;
  customerPhone?: string | null;
  shippingAddress?: string | null;
  shippingMethod?: string | null;
  relayDetails?: any;
}): ParsedRecipientAddress {
  let relayObj: any = null;
  if (order.relayDetails) {
    try {
      relayObj =
        typeof order.relayDetails === "string"
          ? JSON.parse(order.relayDetails)
          : order.relayDetails;
    } catch {}
  }

  // For relay orders, prefer billingAddress if stored (so recipient's real street/postal is passed alongside service_point),
  // otherwise fall back to shippingAddress / relayDetails.address
  const rawAddress =
    order.shippingMethod === "relay" && relayObj?.billingAddress
      ? String(relayObj.billingAddress)
      : String(order.shippingAddress || relayObj?.address || "");

  const lines = rawAddress
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  let country = order.shippingMethod === "denmark" ? "DK" : "FR";
  const lastLineLower = (lines[lines.length - 1] || "").toLowerCase();
  let countryLineUsed = false;

  if (lastLineLower === "france" || lastLineLower === "fr") {
    country = "FR";
    countryLineUsed = true;
  } else if (lastLineLower === "belgique" || lastLineLower === "belgium" || lastLineLower === "be") {
    country = "BE";
    countryLineUsed = true;
  } else if (lastLineLower === "danemark" || lastLineLower === "denmark" || lastLineLower === "dk") {
    country = "DK";
    countryLineUsed = true;
  } else if (/^[a-z]{2}$/i.test(lastLineLower)) {
    country = lastLineLower.toUpperCase();
    countryLineUsed = true;
  }

  const bodyLines = countryLineUsed ? lines.slice(0, -1) : [...lines];

  // Drop first line if it matches customerName
  const normCust = normalizeStr(order.customerName || "");
  if (bodyLines.length > 1 && normCust && normalizeStr(bodyLines[0]) === normCust) {
    bodyLines.shift();
  }

  let postalCode = "";
  let city = "";
  let streetLine = "";
  let address2 = "";

  // Find zip + city line (supports 5-digit FR or 4-digit BE/DK)
  let zipLineIdx = -1;
  for (let i = bodyLines.length - 1; i >= 0; i--) {
    const m = bodyLines[i].match(/\b(\d{4,5})\b\s+(.+)/);
    if (m) {
      postalCode = m[1];
      city = m[2].trim();
      zipLineIdx = i;
      break;
    }
  }

  if (zipLineIdx !== -1) {
    const beforeZip = bodyLines.slice(0, zipLineIdx);
    // Also handle "183 RUE ATHENA, 38490 AOSTE" single-line format
    const zipLinePrefix = bodyLines[zipLineIdx]
      .replace(new RegExp(`[,\\s]*\\b${postalCode}\\b.*$`), "")
      .trim();
    if (beforeZip.length > 0) {
      streetLine = beforeZip[0];
      if (beforeZip.length > 1) {
        address2 = beforeZip.slice(1).join(", ");
      }
    } else if (zipLinePrefix) {
      streetLine = zipLinePrefix;
    }
  } else {
    streetLine = bodyLines[0] || "";
    address2 = bodyLines.slice(1).join(", ");
  }

  // Split house number from street if leading digits (e.g. "40 rue du Hoccart" -> houseNumber: "40", street: "rue du Hoccart")
  let houseNumber = "";
  let street = streetLine;
  const leadingNumMatch = streetLine.match(/^(\d+[A-Za-z]?(?:\s*(?:bis|ter|quater))?)[,\s]+(.+)$/i);
  if (leadingNumMatch) {
    houseNumber = leadingNumMatch[1].trim();
    street = leadingNumMatch[2].trim();
  }

  return {
    name: order.customerName || "Client Spoolio",
    email: order.email || "",
    phone: order.customerPhone || "",
    street: street || streetLine || "Adresse non précisée",
    houseNumber,
    address2,
    postalCode,
    city,
    country,
  };
}

export async function createSendcloudParcel(params: {
  orderId: string;
  recipient: ParsedRecipientAddress;
  shippingMethodId: number;
  weightKg: number;
  servicePointId?: number | null;
  senderAddressId?: number | null;
}): Promise<{
  parcelId: number;
  trackingNumber: string;
  trackingUrl: string;
  carrierCode: string;
  labelNormalPrinter: string[];
  labelPrinter10x15: string | null;
}> {
  const senderId = params.senderAddressId ?? (await getSendcloudSenderAddressId());

  const parcelPayload: Record<string, any> = {
    name: params.recipient.name,
    address: params.recipient.street,
    house_number: params.recipient.houseNumber || "",
    address_2: params.recipient.address2 || "",
    city: params.recipient.city,
    postal_code: params.recipient.postalCode,
    country: params.recipient.country.toUpperCase(),
    email: params.recipient.email,
    telephone: params.recipient.phone || "",
    order_number: params.orderId,
    weight: Math.max(0.05, Number(params.weightKg) || 0.25).toFixed(3),
    shipment: {
      id: Number(params.shippingMethodId),
    },
    request_label: true,
  };

  if (senderId) {
    parcelPayload.from_address = senderId;
  }

  if (params.servicePointId) {
    parcelPayload.to_service_point = Number(params.servicePointId);
  }

  const res = await fetch(`${SENDCLOUD_API_BASE}/parcels`, {
    method: "POST",
    headers: {
      Authorization: getAuthHeader(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ parcel: parcelPayload }),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const errMsg =
      data?.error?.message ||
      (typeof data?.error === "string" ? data.error : null) ||
      JSON.stringify(data).slice(0, 300);
    throw new Error(`Erreur Sendcloud (${res.status}) : ${errMsg}`);
  }

  const parcel = data?.parcel;
  if (!parcel?.id) {
    throw new Error("Réponse Sendcloud incomplète (parcel.id manquant).");
  }

  return {
    parcelId: Number(parcel.id),
    trackingNumber: String(parcel.tracking_number || ""),
    trackingUrl: String(parcel.tracking_url || ""),
    carrierCode: String(parcel.carrier?.code || ""),
    labelNormalPrinter: Array.isArray(parcel.label?.normal_printer)
      ? parcel.label.normal_printer
      : [],
    labelPrinter10x15: parcel.label?.label_printer || null,
  };
}

export async function fetchSendcloudLabelPdf(
  parcelId: number,
  format: "a4" | "a6" = "a4"
): Promise<ArrayBuffer> {
  const endpoint =
    format === "a6"
      ? `${SENDCLOUD_API_BASE}/labels/label_printer/${parcelId}`
      : `${SENDCLOUD_API_BASE}/labels/normal_printer/${parcelId}?start_from=0`;

  const res = await fetch(endpoint, {
    headers: {
      Authorization: getAuthHeader(),
      Accept: "application/pdf",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Impossible de télécharger le PDF Sendcloud (${res.status}): ${txt.slice(0, 200)}`);
  }

  return res.arrayBuffer();
}
