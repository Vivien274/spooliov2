import fs from "fs";
import path from "path";

export interface HeroCouleursImage {
  id: string;
  url: string;
  alt: string;
  active: boolean;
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

    cleaned.push({ id, url, alt, active });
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
