export interface VariationsPackConfig {
  enabled: boolean;
  price: number;
  attributeName?: string;
  label?: string;
}

export interface ResolvedVariationsPack {
  packId: string;
  productId: number;
  name: string;
  slug: string;
  attributeName: string;
  versions: string[];
  count: number;
  price: number;
  totalUnitValue: number;
  savingsAmount: number;
  image: string;
  isAvailable: boolean;
  packComponents: {
    productId: number;
    name: string;
    quantity: number;
    variant: string;
    image?: string;
    slug?: string;
  }[];
}

interface RawProductAttr {
  name?: string;
  options?: string[];
}

interface RawVariationPrice {
  combination?: Record<string, string>;
  price?: string | number;
  imageSrc?: string;
}

/**
 * Resolves a product's manually enabled `variationsPack` config.
 * Returns null if not explicitly enabled on this product or if no attribute has >= 2 options.
 */
export function resolveVariationsPack(product: {
  id: number;
  name: string;
  slug: string;
  price: string | number;
  stock?: number | null;
  images?: { src: string }[];
  attributes?: unknown;
}): ResolvedVariationsPack | null {
  if (!product || !product.attributes) return null;

  let attrsObj: Record<string, unknown> | null = null;
  if (typeof product.attributes === "string") {
    try {
      const parsed = JSON.parse(product.attributes);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        attrsObj = parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  } else if (typeof product.attributes === "object" && !Array.isArray(product.attributes)) {
    attrsObj = product.attributes as Record<string, unknown>;
  }

  if (!attrsObj) return null;

  const vpConfig = attrsObj.variationsPack as VariationsPackConfig | undefined;
  if (!vpConfig || !vpConfig.enabled) return null;

  const packPrice = typeof vpConfig.price === "number" ? vpConfig.price : parseFloat(String(vpConfig.price));
  if (isNaN(packPrice) || packPrice < 0) return null;

  const attrsList: RawProductAttr[] = Array.isArray(attrsObj.attributes)
    ? (attrsObj.attributes as RawProductAttr[])
    : [];

  const eligibleAttrs = attrsList.filter(
    (a) => a && typeof a.name === "string" && Array.isArray(a.options) && a.options.filter((o) => String(o).trim()).length >= 2
  );

  if (eligibleAttrs.length === 0) return null;

  const targetAttr =
    (vpConfig.attributeName
      ? eligibleAttrs.find((a) => a.name === vpConfig.attributeName)
      : null) || eligibleAttrs[0];

  const attrName = targetAttr.name || "Version";
  const versions = (targetAttr.options || []).map((o) => String(o).trim()).filter(Boolean);
  if (versions.length < 2) return null;

  const baseUnitPrice = parseFloat(String(product.price || "0")) || 0;
  const variationPrices: RawVariationPrice[] = Array.isArray(attrsObj.variationPrices)
    ? (attrsObj.variationPrices as RawVariationPrice[])
    : [];

  let totalUnitValue = 0;
  const mainImage = product.images && product.images.length > 0 ? product.images[0].src : "";

  const packComponents = versions.map((option) => {
    const matchedVar = variationPrices.find(
      (vp) => vp?.combination && vp.combination[attrName] === option
    );
    const varPrice =
      matchedVar && matchedVar.price !== undefined && matchedVar.price !== ""
        ? parseFloat(String(matchedVar.price))
        : baseUnitPrice;

    totalUnitValue += isNaN(varPrice) ? baseUnitPrice : varPrice;

    return {
      productId: product.id,
      name: product.name,
      quantity: 1,
      variant: `${attrName}: ${option}`,
      image: matchedVar?.imageSrc || mainImage,
      slug: product.slug,
    };
  });

  const roundedTotalUnitValue = Math.round(totalUnitValue * 100) / 100;
  const roundedPackPrice = Math.round(packPrice * 100) / 100;
  const savingsAmount = Math.max(0, Math.round((roundedTotalUnitValue - roundedPackPrice) * 100) / 100);

  const packName =
    vpConfig.label && vpConfig.label.trim().length > 0
      ? vpConfig.label.trim()
      : `${product.name} — Pack des ${versions.length} versions`;

  const isAvailable = product.stock !== 0 && product.stock !== -2;

  return {
    packId: `varpack-${product.id}`,
    productId: product.id,
    name: packName,
    slug: product.slug,
    attributeName: attrName,
    versions,
    count: versions.length,
    price: roundedPackPrice,
    totalUnitValue: roundedTotalUnitValue,
    savingsAmount,
    image: mainImage,
    isAvailable,
    packComponents,
  };
}
