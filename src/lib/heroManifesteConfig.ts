export type HeroHorizontalAlign = "left" | "center" | "right";
export type HeroVerticalAlign = "top" | "center" | "bottom";

export interface HeroManifesteConfig {
  /** Phrase multi-lignes (séparées par \n) */
  headline: string;
  /** Petite phrase sous le titre principal (optionnelle) */
  subtitle: string;
  /** Liste des mots ou expressions à colorer */
  highlightedWords: string[];
  /** Couleur hexadécimale d'accentuation */
  accentColor: string;
  /** Alignement horizontal du titre */
  horizontalAlign: HeroHorizontalAlign;
  /** Alignement vertical du titre dans le hero */
  verticalAlign: HeroVerticalAlign;
  /** URL de l'image détourée à droite */
  imageUrl: string;
  /** Texte alternatif de l'image */
  imageAlt: string;
  /** Décalage horizontal relatif en % (-50 à 50, 0 = position par défaut) */
  imageOffsetX: number;
  /** Décalage vertical relatif en % (-50 à 50, 0 = position par défaut) */
  imageOffsetY: number;
  /** Échelle de l'image en % (50 à 160, 100 = taille par défaut) */
  imageScale: number;
}

export const DEFAULT_HERO_MANIFESTE: HeroManifesteConfig = {
  headline: "SUPERFLU,\nMAIS\nBIEN FAIT.",
  subtitle: "L'atelier d'objets pop qui ont une tronche. Faits dans le Nord.",
  highlightedWords: ["BIEN FAIT."],
  accentColor: "#37F785",
  horizontalAlign: "left",
  verticalAlign: "center",
  imageUrl: "/images/hero/hero-objet.webp",
  imageAlt: "Objet Spoolio imprimé en 3D",
  imageOffsetX: 0,
  imageOffsetY: 0,
  imageScale: 100,
};

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function normalizeHeroManifesteConfig(
  raw?: Partial<HeroManifesteConfig> | null
): HeroManifesteConfig {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_HERO_MANIFESTE };
  }

  const horizontalAlign: HeroHorizontalAlign =
    raw.horizontalAlign === "left" ||
    raw.horizontalAlign === "center" ||
    raw.horizontalAlign === "right"
      ? raw.horizontalAlign
      : DEFAULT_HERO_MANIFESTE.horizontalAlign;

  const verticalAlign: HeroVerticalAlign =
    raw.verticalAlign === "top" ||
    raw.verticalAlign === "center" ||
    raw.verticalAlign === "bottom"
      ? raw.verticalAlign
      : DEFAULT_HERO_MANIFESTE.verticalAlign;

  let highlightedWords: string[] = DEFAULT_HERO_MANIFESTE.highlightedWords;
  if (Array.isArray(raw.highlightedWords)) {
    highlightedWords = raw.highlightedWords
      .map((w) => (typeof w === "string" ? w.trim() : ""))
      .filter(Boolean);
  }

  const accentColor =
    typeof raw.accentColor === "string" && /^#[0-9a-fA-F]{3,8}$/.test(raw.accentColor.trim())
      ? raw.accentColor.trim()
      : DEFAULT_HERO_MANIFESTE.accentColor;

  return {
    headline:
      typeof raw.headline === "string" && raw.headline.trim().length > 0
        ? raw.headline
        : DEFAULT_HERO_MANIFESTE.headline,
    subtitle:
      typeof raw.subtitle === "string"
        ? raw.subtitle
        : DEFAULT_HERO_MANIFESTE.subtitle,
    highlightedWords,
    accentColor,
    horizontalAlign,
    verticalAlign,
    imageUrl:
      typeof raw.imageUrl === "string" && raw.imageUrl.trim().length > 0
        ? raw.imageUrl.trim()
        : DEFAULT_HERO_MANIFESTE.imageUrl,
    imageAlt:
      typeof raw.imageAlt === "string" && raw.imageAlt.trim().length > 0
        ? raw.imageAlt.trim()
        : DEFAULT_HERO_MANIFESTE.imageAlt,
    imageOffsetX: clampNumber(raw.imageOffsetX, -60, 60, DEFAULT_HERO_MANIFESTE.imageOffsetX),
    imageOffsetY: clampNumber(raw.imageOffsetY, -60, 60, DEFAULT_HERO_MANIFESTE.imageOffsetY),
    imageScale: clampNumber(raw.imageScale, 40, 180, DEFAULT_HERO_MANIFESTE.imageScale),
  };
}

export interface HighlightSegment {
  text: string;
  highlighted: boolean;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Splits a single headline line into normal and highlighted segments.
 * Longest tokens match first so multi-word phrases like "BIEN FAIT." take precedence over single words.
 */
export function splitLineWithHighlights(
  line: string,
  highlightedWords: string[]
): HighlightSegment[] {
  const tokens = Array.from(
    new Set(
      highlightedWords
        .map((t) => t.trim())
        .filter(Boolean)
    )
  ).sort((a, b) => b.length - a.length);

  if (tokens.length === 0 || !line) {
    return [{ text: line, highlighted: false }];
  }

  const pattern = new RegExp(`(${tokens.map(escapeRegExp).join("|")})`, "gi");
  const parts = line.split(pattern).filter((p) => p.length > 0);
  const lowerTokens = new Set(tokens.map((t) => t.toLowerCase()));

  return parts.map((part) => ({
    text: part,
    highlighted: lowerTokens.has(part.toLowerCase()),
  }));
}

export function getHeroHorizontalAlignClass(align: HeroHorizontalAlign): string {
  switch (align) {
    case "center":
      return "text-center";
    case "right":
      return "text-right";
    case "left":
    default:
      return "text-left";
  }
}

export function getHeroVerticalAlignClasses(align: HeroVerticalAlign): {
  sectionJustify: string;
  contentPadding: string;
} {
  switch (align) {
    case "top":
      return {
        sectionJustify: "justify-start",
        contentPadding: "pt-32 sm:pt-36 lg:pt-36 pb-6 lg:pb-16",
      };
    case "bottom":
      return {
        sectionJustify: "justify-end",
        contentPadding: "pt-28 sm:pt-32 lg:pt-36 pb-10 sm:pb-14 lg:pb-20",
      };
    case "center":
    default:
      return {
        sectionJustify: "justify-start lg:justify-center",
        contentPadding: "pt-40 sm:pt-40 lg:pt-40 pb-6 lg:pb-16",
      };
  }
}
