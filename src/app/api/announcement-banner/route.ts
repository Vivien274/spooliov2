import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export interface AnnouncementBannerConfig {
  enabled: boolean;
  badgeText: string;
  message: string;
  buttonText?: string;
  buttonLink?: string;
  bgGradient?: string;
  dismissible: boolean;
}

export const DEFAULT_BANNER_CONFIG: AnnouncementBannerConfig = {
  enabled: false,
  badgeText: "",
  message: "Ça part vite en ce moment 🔥 Expédition sous X jours ouvrés",
  buttonText: "",
  buttonLink: "",
  bgGradient: "from-[#0D0D0D] via-[#0D0D0D] to-[#0D0D0D]",
  dismissible: true,
};

export async function GET() {
  try {
    const page = await prisma.page.findUnique({
      where: { slug: "config-announcement-banner" },
    });

    if (!page) {
      return NextResponse.json(
        {
          success: true,
          config: DEFAULT_BANNER_CONFIG,
        },
        {
          headers: {
            "Cache-Control": "no-store, max-age=0",
          },
        }
      );
    }

    let config = DEFAULT_BANNER_CONFIG;
    try {
      const parsed = JSON.parse(page.content);
      config = { ...DEFAULT_BANNER_CONFIG, ...parsed };
    } catch {
      config = DEFAULT_BANNER_CONFIG;
    }

    return NextResponse.json(
      { success: true, config },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (e: any) {
    console.warn("Error fetching announcement banner config:", e.message || e);
    return NextResponse.json({ success: true, config: DEFAULT_BANNER_CONFIG });
  }
}
