import type { CartItem } from "@/context/CartContext";

/**
 * Retourne le nom court d'un article : texte avant "—", "–" ou "•" (casse normale).
 * Pour les packs, conserve l'intitulé court (ex: "Pack de 6 porte-clés").
 */
export function getShortProductName(name: string): string {
  const cleaned = (name || "").trim();
  const splitIdx = cleaned.search(/\s*[—–•]\s*/);
  if (splitIdx > 0) {
    const before = cleaned.slice(0, splitIdx).trim();
    if (before.length > 0 && before.toLowerCase() !== "pack") {
      return before;
    }
  }
  return cleaned;
}

/**
 * Résumé en une seule ligne pour un pack (sans étiquette ni cadre).
 * Évite toute répétition si le nom court indique déjà "Pack de N ...".
 */
export function formatPackLine(item: CartItem, shortName: string): string {
  if (!item.isPack || !item.packComponents || item.packComponents.length === 0) {
    return "";
  }
  if (/^pack\s+de\s+\d+/i.test(shortName)) {
    return "";
  }
  const totalCount = item.packComponents.reduce(
    (sum, c) => sum + (c.quantity || 1),
    0
  );
  if (totalCount <= 0) return "";
  const allKeychains = item.packComponents.every((c) =>
    /porte-cl[ée]/i.test(c.name || "")
  );
  if (allKeychains) {
    return `Pack de ${totalCount} porte-clé${totalCount > 1 ? "s" : ""}`;
  }
  return `Pack de ${totalCount} objet${totalCount > 1 ? "s" : ""}`;
}

/**
 * Formate les options affichées sur une seule ligne : sans intitulé, séparées par " · ".
 * Masque "Version standard" à l'affichage sans modifier les options enregistrées.
 */
export function formatDisplayOptions(item: CartItem): string {
  const entries = Object.entries(item.selectedOptions || {}).filter(
    ([key, val]) => !key.startsWith("_") && Boolean(val && String(val).trim())
  );
  if (entries.length === 0) return "";

  const values: string[] = [];
  for (const [, rawVal] of entries) {
    const val = String(rawVal).trim();
    if (/version\s+standard/i.test(val)) {
      continue;
    }
    if (/^version\s+[ée]tanche/i.test(val)) {
      values.push("Étanche");
    } else {
      values.push(val);
    }
  }

  return values.join(" · ");
}
