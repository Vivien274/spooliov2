/**
 * Sendcloud API v3 Client Helper
 * Real integration for automated Mondial Relay, Colissimo & international shipping labels.
 */

const SENDCLOUD_V2_BASE = "https://panel.sendcloud.sc/api/v2";
const SENDCLOUD_V3_BASE = "https://panel.sendcloud.sc/api/v3";
const SENDCLOUD_SP_BASE = "https://servicepoints.sendcloud.sc/api/v2";

export interface SendcloudShippingOption {
  code: string;
  name: string;
  carrier: string;
  lastMile: string;
  price: number | null;
  currency: string;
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

export interface SendcloudSenderAddress {
  id: number;
  company_name: string;
  contact_name: string;
  email: string;
  telephone: string;
  street: string;
  house_number: string;
  postal_code: string;
  city: string;
  country: string;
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

let cachedSenderAddress: { addr: SendcloudSenderAddress; ts: number } | null = null;
const CACHE_TTL_MS = 15 * 60 * 1000;

export async function getSendcloudSenderAddress(): Promise<SendcloudSenderAddress | null> {
  if (cachedSenderAddress && Date.now() - cachedSenderAddress.ts < CACHE_TTL_MS) {
    return cachedSenderAddress.addr;
  }
  const res = await fetch(`${SENDCLOUD_V2_BASE}/user/addresses/sender`, {
    headers: { Authorization: getAuthHeader() },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = await res.json();
  const first = Array.isArray(data?.sender_addresses) ? data.sender_addresses[0] : null;
  if (first?.id) {
    const addr: SendcloudSenderAddress = {
      id: Number(first.id),
      company_name: String(first.company_name || "Spoolio.fr"),
      contact_name: String(first.contact_name || "Vivien Bocquelet"),
      email: String(first.email || "contact@spoolio.fr"),
      telephone: String(first.telephone || "+33634725513"),
      street: String(first.street || "rue du Hoccart"),
      house_number: String(first.house_number || "40"),
      postal_code: String(first.postal_code || "59560"),
      city: String(first.city || "Comines"),
      country: String(first.country || "FR"),
    };
    cachedSenderAddress = { addr, ts: Date.now() };
    return addr;
  }
  return null;
}

export async function getSendcloudShippingOptionsV3(params: {
  toCountry: string;
  weightKg: number;
  isServicePoint: boolean;
  isLocker?: boolean;
}): Promise<{
  methods: SendcloudShippingOption[];
  recommendedOptionCode: string | null;
}> {
  const country = (params.toCountry || "FR").toUpperCase();
  const weightVal = Math.max(0.05, Number(params.weightKg) || 0.25);

  const res = await fetch(`${SENDCLOUD_V3_BASE}/fetch-shipping-options`, {
    method: "POST",
    headers: {
      Authorization: getAuthHeader(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from_country_code: "FR",
      to_country_code: country,
      weight: {
        value: weightVal,
        unit: "kg",
      },
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Sendcloud v3 fetch-shipping-options HTTP ${res.status}: ${txt.slice(0, 250)}`);
  }

  const data = await res.json();
  const rawList = Array.isArray(data?.data) ? data.data : [];

  const allOptions: SendcloudShippingOption[] = rawList
    .filter((o: any) => {
      const c = String(o.carrier?.code || "");
      return c !== "test_carrier" && c !== "sendcloud";
    })
    .map((o: any) => {
      const qPrice = o.quotes?.[0]?.price?.total?.value;
      const qCurr = o.quotes?.[0]?.price?.total?.currency || "EUR";
      return {
        code: String(o.code || ""),
        name: String(o.name || o.code || ""),
        carrier: String(o.carrier?.code || ""),
        lastMile: String(o.functionalities?.last_mile || "home_delivery"),
        price: qPrice !== undefined && qPrice !== null ? parseFloat(String(qPrice)) : null,
        currency: String(qCurr),
        countryIso: country,
      };
    });

  const filtered = allOptions
    .filter((o) => {
      const nameLower = o.name.toLowerCase();
      if (nameLower.includes(" qr") || o.code.includes("labelless") || o.code.includes("service_point_qr")) {
        return false;
      }
      if (params.isServicePoint) {
        return (
          o.lastMile === "service_point" ||
          o.lastMile === "locker" ||
          o.lastMile === "locker_or_service_point"
        );
      }
      return o.lastMile === "home_delivery" || o.lastMile === "mailbox";
    })
    .sort((a, b) => (a.price ?? 9999) - (b.price ?? 9999));

  let recommended: SendcloudShippingOption | undefined;
  if (params.isServicePoint) {
    if (params.isLocker) {
      recommended = filtered.find(
        (o) => o.carrier === "mondial_relay" && o.lastMile === "locker"
      );
    }
    if (!recommended) {
      recommended = filtered.find(
        (o) => o.carrier === "mondial_relay" && o.lastMile === "service_point"
      );
    }
    if (!recommended) {
      recommended = filtered.find((o) => o.carrier === "mondial_relay") || filtered[0];
    }
  } else {
    recommended =
      filtered.find(
        (o) =>
          o.carrier === "colissimo" &&
          !o.name.toLowerCase().includes("signature")
      ) || filtered[0];
  }

  return {
    methods: filtered,
    recommendedOptionCode: recommended ? recommended.code : null,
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

  let match = rawCodeDigits
    ? list.find((sp: any) => {
        const spDigits = String(sp.code || "").replace(/\D/g, "").replace(/^0+/, "");
        return spDigits && spDigits === rawCodeDigits;
      })
    : null;

  if (!match && normTargetName) {
    match = list.find((sp: any) => normalizeStr(sp.name || "") === normTargetName);
  }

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

  const normCust = normalizeStr(order.customerName || "");
  if (bodyLines.length > 1 && normCust && normalizeStr(bodyLines[0]) === normCust) {
    bodyLines.shift();
  }

  let postalCode = "";
  let city = "";
  let streetLine = "";
  let address2 = "";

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

export async function createSendcloudShipmentV3(params: {
  orderId: string;
  recipient: ParsedRecipientAddress;
  shippingOptionCode: string;
  weightKg: number;
  servicePointId?: number | null;
}): Promise<{
  parcelId: number;
  trackingNumber: string;
  trackingUrl: string;
  carrierCode: string;
}> {
  const sender = await getSendcloudSenderAddress();

  const fromAddress = sender
    ? {
        name: sender.contact_name || "Vivien Bocquelet",
        company_name: sender.company_name || "Spoolio.fr",
        address_line_1: [sender.house_number, sender.street].filter(Boolean).join(" ").trim(),
        postal_code: sender.postal_code,
        city: sender.city,
        country_code: sender.country.toUpperCase(),
        email: sender.email,
        phone_number: sender.telephone,
      }
    : {
        name: "Vivien Bocquelet",
        company_name: "Spoolio.fr",
        address_line_1: "40 rue du Hoccart",
        postal_code: "59560",
        city: "Comines",
        country_code: "FR",
        email: "contact@spoolio.fr",
        phone_number: "+33634725513",
      };

  const toAddressLine1 = [params.recipient.houseNumber, params.recipient.street]
    .filter(Boolean)
    .join(" ")
    .trim();

  const toAddress: Record<string, any> = {
    name: params.recipient.name || "Client Spoolio",
    address_line_1: toAddressLine1 || "Adresse non précisée",
    postal_code: params.recipient.postalCode,
    city: params.recipient.city,
    country_code: params.recipient.country.toUpperCase(),
  };
  if (params.recipient.address2) {
    toAddress.address_line_2 = params.recipient.address2;
  }
  if (params.recipient.email) {
    toAddress.email = params.recipient.email;
  }
  if (params.recipient.phone) {
    toAddress.phone_number = params.recipient.phone;
  }

  const payload: Record<string, any> = {
    order_number: params.orderId,
    from_address: fromAddress,
    to_address: toAddress,
    ship_with: {
      type: "shipping_option_code",
      properties: {
        shipping_option_code: params.shippingOptionCode,
      },
    },
    parcels: [
      {
        weight: {
          value: Math.max(0.05, Number(params.weightKg) || 0.25),
          unit: "kg",
        },
      },
    ],
  };

  if (params.servicePointId) {
    payload.to_service_point = {
      id: Number(params.servicePointId),
    };
  }

  const res = await fetch(`${SENDCLOUD_V3_BASE}/shipments/announce`, {
    method: "POST",
    headers: {
      Authorization: getAuthHeader(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    let errMsg = `HTTP ${res.status}`;
    if (Array.isArray(data?.errors) && data.errors.length > 0) {
      errMsg = data.errors
        .map((e: any) =>
          e.source?.pointer ? `${e.source.pointer}: ${e.detail}` : e.detail || e.title || JSON.stringify(e)
        )
        .join(" | ");
    } else if (data?.error?.message) {
      errMsg = data.error.message;
    } else if (typeof data?.detail === "string") {
      errMsg = data.detail;
    }
    throw new Error(`Erreur Sendcloud (${res.status}) : ${errMsg}`);
  }

  const shipment = data?.data || data;
  const firstParcel = Array.isArray(shipment?.parcels) ? shipment.parcels[0] : null;

  if (!firstParcel?.id) {
    throw new Error("Réponse Sendcloud v3 incomplète (parcel.id manquant).");
  }

  return {
    parcelId: Number(firstParcel.id),
    trackingNumber: String(firstParcel.tracking_number || ""),
    trackingUrl: String(firstParcel.tracking_url || ""),
    carrierCode: String(shipment?.carrier?.code || params.shippingOptionCode.split(":")[0] || ""),
  };
}

export async function findExistingSendcloudParcel(params: {
  orderId?: string | null;
  trackingNumber?: string | null;
}): Promise<{
  parcelId: number;
  trackingNumber: string;
  trackingUrl: string;
  statusMessage: string;
} | null> {
  const queries: string[] = [];
  if (params.trackingNumber?.trim()) {
    queries.push(`tracking_number=${encodeURIComponent(params.trackingNumber.trim())}`);
  }
  if (params.orderId?.trim()) {
    queries.push(`order_number=${encodeURIComponent(params.orderId.trim())}`);
  }

  for (const qs of queries) {
    try {
      const res = await fetch(`${SENDCLOUD_V2_BASE}/parcels?${qs}`, {
        headers: { Authorization: getAuthHeader() },
        cache: "no-store",
      });
      if (!res.ok) continue;
      const data = await res.json();
      const parcels = Array.isArray(data?.parcels) ? data.parcels : [];
      // Prefer non-cancelled parcels that have a label
      const valid = parcels.find(
        (p: any) =>
          p?.id &&
          p?.label &&
          p?.status?.id !== 2000 &&
          !String(p?.status?.message || "").toLowerCase().includes("cancel")
      );
      if (valid) {
        return {
          parcelId: Number(valid.id),
          trackingNumber: String(valid.tracking_number || params.trackingNumber || ""),
          trackingUrl: String(valid.tracking_url || ""),
          statusMessage: String(valid.status?.message || ""),
        };
      }
    } catch {
      // try next query
    }
  }
  return null;
}

export async function fetchSendcloudLabelPdf(
  parcelId: number,
  format: "a4" | "a6" = "a4"
): Promise<ArrayBuffer> {
  const paperSize = format === "a6" ? "A6" : "A4";
  const v3Url = `${SENDCLOUD_V3_BASE}/parcels/${parcelId}/documents/label?paper_size=${paperSize}`;

  const res = await fetch(v3Url, {
    headers: {
      Authorization: getAuthHeader(),
      Accept: "application/pdf",
    },
    cache: "no-store",
  });

  if (res.ok) {
    return res.arrayBuffer();
  }

  // Fallback to v2 label download endpoint if v3 document route returns an error
  const v2Url =
    format === "a6"
      ? `${SENDCLOUD_V2_BASE}/labels/label_printer/${parcelId}`
      : `${SENDCLOUD_V2_BASE}/labels/normal_printer/${parcelId}?start_from=0`;

  const fallbackRes = await fetch(v2Url, {
    headers: {
      Authorization: getAuthHeader(),
      Accept: "application/pdf",
    },
    cache: "no-store",
  });

  if (!fallbackRes.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`Impossible de télécharger le PDF Sendcloud (${res.status}): ${txt.slice(0, 200)}`);
  }

  return fallbackRes.arrayBuffer();
}
