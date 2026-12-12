import crypto from "crypto";

export interface CustomOrderPayload {
  id: string;
  name: string;
  price: number;
  qty: number;
  note?: string;
  iat: number;
}

function getSigningSecret(): string {
  return process.env.JWT_SECRET || "spoolio-ultra-secure-key-928372651";
}

function toBase64Url(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Buffer {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, "base64");
}

export function signCustomOrderToken(payload: CustomOrderPayload): string {
  const encoded = toBase64Url(JSON.stringify(payload));
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest();
  return `${encoded}.${toBase64Url(sig)}`;
}

export function verifyCustomOrderToken(token: string): CustomOrderPayload | null {
  try {
    if (!token || typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length !== 2) return null;
    const [encoded, providedSig] = parts;
    if (!encoded || !providedSig) return null;

    const expectedSigBuf = crypto
      .createHmac("sha256", getSigningSecret())
      .update(encoded)
      .digest();
    const providedSigBuf = fromBase64Url(providedSig);

    if (expectedSigBuf.length !== providedSigBuf.length) return null;
    if (!crypto.timingSafeEqual(expectedSigBuf, providedSigBuf)) return null;

    const parsed = JSON.parse(fromBase64Url(encoded).toString("utf8"));
    if (
      !parsed ||
      typeof parsed.id !== "string" ||
      typeof parsed.name !== "string" ||
      !parsed.name.trim() ||
      typeof parsed.price !== "number" ||
      !isFinite(parsed.price) ||
      parsed.price <= 0
    ) {
      return null;
    }

    return {
      id: parsed.id,
      name: parsed.name.trim(),
      price: Math.round(parsed.price * 100) / 100,
      qty: Math.max(1, Math.min(99, parseInt(String(parsed.qty || 1), 10) || 1)),
      note: typeof parsed.note === "string" ? parsed.note.trim() : undefined,
      iat: Number(parsed.iat) || 0,
    };
  } catch {
    return null;
  }
}
