export interface WaterproofOptionConfig {
  enabled: boolean;
  extraPrice: number;
  standardLabel?: string;
  standardDescription?: string;
  waterproofLabel?: string;
  waterproofDescription?: string;
}

export interface ResolvedWaterproofOption {
  enabled: true;
  extraPrice: number;
  standardLabel: string;
  standardDescription: string;
  waterproofLabel: string;
  waterproofDescription: string;
}

export const DEFAULT_WATERPROOF_OPTION: Omit<ResolvedWaterproofOption, "enabled"> = {
  extraPrice: 5,
  standardLabel: "Version standard (non étanche)",
  standardDescription: "Impression fine et légère, idéale pour fleurs séchées ou déco.",
  waterproofLabel: "Version étanche (résine)",
  waterproofDescription: "Couche de résine étanche + parois renforcées, prête pour l'eau et les fleurs fraîches.",
};

/**
 * Resolves a product's optional vase waterproof upgrade config from `product.attributes`.
 * Returns null if not explicitly enabled on this product.
 */
export function resolveWaterproofOption(product?: {
  attributes?: unknown;
} | null): ResolvedWaterproofOption | null {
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

  const raw = attrsObj.waterproofOption as Partial<WaterproofOptionConfig> | undefined;
  if (!raw || !raw.enabled) return null;

  const parsedExtra =
    typeof raw.extraPrice === "number"
      ? raw.extraPrice
      : parseFloat(String(raw.extraPrice ?? DEFAULT_WATERPROOF_OPTION.extraPrice));
  const extraPrice =
    isNaN(parsedExtra) || parsedExtra < 0
      ? DEFAULT_WATERPROOF_OPTION.extraPrice
      : Math.round(parsedExtra * 100) / 100;

  return {
    enabled: true,
    extraPrice,
    standardLabel:
      typeof raw.standardLabel === "string" && raw.standardLabel.trim()
        ? raw.standardLabel.trim()
        : DEFAULT_WATERPROOF_OPTION.standardLabel,
    standardDescription:
      typeof raw.standardDescription === "string" && raw.standardDescription.trim()
        ? raw.standardDescription.trim()
        : DEFAULT_WATERPROOF_OPTION.standardDescription,
    waterproofLabel:
      typeof raw.waterproofLabel === "string" && raw.waterproofLabel.trim()
        ? raw.waterproofLabel.trim()
        : DEFAULT_WATERPROOF_OPTION.waterproofLabel,
    waterproofDescription:
      typeof raw.waterproofDescription === "string" && raw.waterproofDescription.trim()
        ? raw.waterproofDescription.trim()
        : DEFAULT_WATERPROOF_OPTION.waterproofDescription,
  };
}
