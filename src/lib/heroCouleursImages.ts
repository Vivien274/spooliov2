import fs from "fs";
import path from "path";
import { prisma } from "@/lib/prisma";

export const HERO_COULEURS_PAGE_SLUG = "config-hero-couleurs";

export interface HeroCouleursImage {
  id: string;
  url: string;
  alt: string;
  active: boolean;
  /** Échelle d'affichage en pourcentage (60 à 160, défaut 100) */
  scale?: number;
  /** Décalage vertical en pourcentage (-25 à 25, défaut 0) */
  offsetY?: number;
}

export interface HeroCouleursConfig {
  images: HeroCouleursImage[];
  bgColors: string[];
}

export const DEFAULT_HERO_COULEURS_BG_COLORS: string[] = [
  "#FF5500",
  "#FFF8EC",
  "#7CC6FF",
];

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function normalizeHeroCouleursBgColors(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [...DEFAULT_HERO_COULEURS_BG_COLORS];
  const valid = raw
    .map((c) => (typeof c === "string" ? c.trim().toUpperCase() : ""))
    .filter((c) => HEX_COLOR_RE.test(c));
  if (valid.length !== 3) return [...DEFAULT_HERO_COULEURS_BG_COLORS];
  return valid;
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.round(Math.min(max, Math.max(min, value)));
}

export const DEFAULT_HERO_COULEURS_IMAGES: HeroCouleursImage[] = [
  {
    id: "plante-yeux",
    url: "/images/hero/hero-objet.webp",
    alt: "Plante Spoolio à gros yeux imprimée en 3D",
    active: true,
  },
];

const DATA_FILE_PATH = path.join(
  process.cwd(),
  "src",
  "data",
  "hero-couleurs-images.json"
);

export function normalizeHeroCouleursImages(raw: unknown): HeroCouleursImage[] {
  if (!Array.isArray(raw)) return DEFAULT_HERO_COULEURS_IMAGES;

  const cleaned: HeroCouleursImage[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i] as Record<string, unknown> | null;
    if (!item || typeof item !== "object") continue;
    const url = typeof item.url === "string" ? item.url.trim() : "";
    if (!url) continue;
    // Autorise uniquement chemins relatifs locaux ou URLs http(s)
    if (!url.startsWith("/") && !url.startsWith("https://") && !url.startsWith("http://")) {
      continue;
    }

    const id =
      typeof item.id === "string" && item.id.trim().length > 0
        ? item.id.trim()
        : `hero-img-${i + 1}-${Date.now()}`;
    const alt =
      typeof item.alt === "string" && item.alt.trim().length > 0
        ? item.alt.trim()
        : "Objet Spoolio imprimé en 3D";
    const active = item.active !== false;
    const scale = clampNumber(item.scale, 60, 160, 100);
    const offsetY = clampNumber(item.offsetY, -25, 25, 0);

    cleaned.push({ id, url, alt, active, scale, offsetY });
  }

  return cleaned.length > 0 ? cleaned : DEFAULT_HERO_COULEURS_IMAGES;
}

export function getHeroCouleursImages(): HeroCouleursImage[] {
  try {
    if (!fs.existsSync(DATA_FILE_PATH)) {
      return DEFAULT_HERO_COULEURS_IMAGES;
    }
    const raw = fs.readFileSync(DATA_FILE_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return normalizeHeroCouleursImages(parsed?.images);
  } catch {
    return DEFAULT_HERO_COULEURS_IMAGES;
  }
}

export function saveHeroCouleursImages(
  images: HeroCouleursImage[]
): HeroCouleursImage[] {
  const normalized = normalizeHeroCouleursImages(images);
  const dir = path.dirname(DATA_FILE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(
    DATA_FILE_PATH,
    JSON.stringify({ images: normalized }, null, 2) + "\n",
    "utf-8"
  );
  return normalized;
}

export async function getHeroCouleursConfigAsync(): Promise<{
  images: HeroCouleursImage[];
  bgColors: string[];
  storage: "database" | "local-json";
}> {
  try {
    const page = await Promise.race([
      prisma.page.findUnique({
        where: { slug: HERO_COULEURS_PAGE_SLUG },
        select: { content: true },
      }),
      new Promise<null>((_, reject) =>
        setTimeout(() => reject(new Error("Hero DB Timeout")), 2500)
      ),
    ]);

    if (page?.content) {
      const parsed = JSON.parse(page.content);
      const list = Array.isArray(parsed) ? parsed : parsed?.images;
      const bgColors = normalizeHeroCouleursBgColors(
        Array.isArray(parsed) ? undefined : parsed?.bgColors
      );
      if (Array.isArray(list) && list.length > 0) {
        return {
          images: normalizeHeroCouleursImages(list),
          bgColors,
          storage: "database",
        };
      }
      return {
        images: getHeroCouleursImages(),
        bgColors,
        storage: "database",
      };
    }
  } catch {
    // Fallback to local JSON if DB is unavailable or entry does not exist yet
  }

  return {
    images: getHeroCouleursImages(),
    bgColors: [...DEFAULT_HERO_COULEURS_BG_COLORS],
    storage: "local-json",
  };
}

export async function saveHeroCouleursConfigAsync(config: {
  images: HeroCouleursImage[];
  bgColors?: unknown;
}): Promise<{
  images: HeroCouleursImage[];
  bgColors: string[];
  storage: "database" | "local-json";
}> {
  const normalizedImages = normalizeHeroCouleursImages(config.images);
  const normalizedBgColors = normalizeHeroCouleursBgColors(config.bgColors);
  const content = JSON.stringify(
    { images: normalizedImages, bgColors: normalizedBgColors },
    null,
    2
  );

  try {
    await prisma.page.upsert({
      where: { slug: HERO_COULEURS_PAGE_SLUG },
      update: {
        title: "Config Hero Couleurs",
        content,
      },
      create: {
        slug: HERO_COULEURS_PAGE_SLUG,
        title: "Config Hero Couleurs",
        content,
      },
    });
    return {
      images: normalizedImages,
      bgColors: normalizedBgColors,
      storage: "database",
    };
  } catch (dbErr) {
    // Try local JSON fallback only when running on a writable filesystem
    try {
      const dir = path.dirname(DATA_FILE_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(DATA_FILE_PATH, content + "\n", "utf-8");
      return {
        images: normalizedImages,
        bgColors: normalizedBgColors,
        storage: "local-json",
      };
    } catch {
      throw dbErr;
    }
  }
}

export async function getHeroCouleursImagesAsync(): Promise<{
  images: HeroCouleursImage[];
  storage: "database" | "local-json";
}> {
  const { images, storage } = await getHeroCouleursConfigAsync();
  return { images, storage };
}

export async function saveHeroCouleursImagesAsync(
  images: HeroCouleursImage[]
): Promise<{
  images: HeroCouleursImage[];
  storage: "database" | "local-json";
}> {
  const { images: saved, storage } = await saveHeroCouleursConfigAsync({ images });
  return { images: saved, storage };
}
