import { prisma } from "@/lib/prisma";

export const HOME_SELECTION_PAGE_SLUG = "config-home-selection";
export const DEFAULT_HOME_DESKTOP_COUNT = 3;
export const DEFAULT_HOME_MOBILE_COUNT = 3;
export const MIN_HOME_SELECTION_COUNT = 1;
export const MAX_HOME_SELECTION_COUNT = 12;

export interface HomeSelectionConfig {
  desktopCount: number;
  mobileCount: number;
}

export const DEFAULT_HOME_SELECTION_CONFIG: HomeSelectionConfig = {
  desktopCount: DEFAULT_HOME_DESKTOP_COUNT,
  mobileCount: DEFAULT_HOME_MOBILE_COUNT,
};

function clampCount(value: unknown, fallback: number): number {
  const num = typeof value === "number" ? value : parseInt(String(value ?? ""), 10);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(MAX_HOME_SELECTION_COUNT, Math.max(MIN_HOME_SELECTION_COUNT, Math.round(num)));
}

export function normalizeHomeSelectionConfig(raw: unknown): HomeSelectionConfig {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_HOME_SELECTION_CONFIG };
  }
  const obj = raw as Record<string, unknown>;
  return {
    desktopCount: clampCount(obj.desktopCount, DEFAULT_HOME_DESKTOP_COUNT),
    mobileCount: clampCount(obj.mobileCount, DEFAULT_HOME_MOBILE_COUNT),
  };
}

export async function getHomeSelectionConfigAsync(): Promise<HomeSelectionConfig> {
  try {
    const page = await Promise.race([
      prisma.page.findUnique({
        where: { slug: HOME_SELECTION_PAGE_SLUG },
        select: { content: true },
      }),
      new Promise<null>((_, reject) =>
        setTimeout(() => reject(new Error("HomeSelection DB Timeout")), 2500)
      ),
    ]);

    if (page?.content) {
      const parsed = JSON.parse(page.content);
      return normalizeHomeSelectionConfig(parsed);
    }
  } catch {
    // Fallback to defaults if DB entry is absent or temporarily unavailable
  }

  return { ...DEFAULT_HOME_SELECTION_CONFIG };
}

export async function saveHomeSelectionConfigAsync(
  raw: Partial<HomeSelectionConfig>
): Promise<HomeSelectionConfig> {
  const config = normalizeHomeSelectionConfig(raw);
  const content = JSON.stringify(config, null, 2);

  await prisma.page.upsert({
    where: { slug: HOME_SELECTION_PAGE_SLUG },
    update: {
      title: "Config Sélection Accueil",
      content,
    },
    create: {
      slug: HOME_SELECTION_PAGE_SLUG,
      title: "Config Sélection Accueil",
      content,
    },
  });

  return config;
}
