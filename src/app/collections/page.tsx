import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { BUSINESS_CONFIG } from "@/lib/businessConfig";
import { generateBreadcrumbsJsonLd } from "@/lib/jsonLd";
import {
  COLLECTIONS_LIST,
  CollectionIconName,
} from "@/config/navigationConfig";
import { COLLECTION_EDITORIAL_CONFIG } from "@/config/collectionEditorialConfig";
import {
  Moon,
  MousePointerClick,
  Bot,
  Shield,
  Eye,
  Package,
  Ghost,
  Gem,
  Sprout,
  Hand,
  ArrowRight,
  Layers,
  Sparkles,
} from "lucide-react";

export const metadata: Metadata = {
  metadataBase: new URL(BUSINESS_CONFIG.siteUrl),
  title: "Les Collections Thématiques — Spoolio V2",
  description:
    "Découvrez les 8 collections et capsules exclusives Spoolio : Cabinet noir, Tactile Lab, Gadgetoids, Fantasy Relics et plus encore. Fabriqué en France à Comines.",
  alternates: {
    canonical: `${BUSINESS_CONFIG.siteUrl}/collections`,
  },
  openGraph: {
    title: "Les Collections Thématiques — Spoolio",
    description:
      "Explorez nos séries d'objets sculpturaux, tactiles et décoratifs imprimés en 3D en séries limitées.",
    url: `${BUSINESS_CONFIG.siteUrl}/collections`,
    siteName: BUSINESS_CONFIG.name,
    locale: "fr_FR",
    type: "website",
  },
};

const ICONS_MAP: Record<CollectionIconName, React.ComponentType<{ className?: string }>> = {
  Moon,
  MousePointerClick,
  Bot,
  Shield,
  Eye,
  Package,
  Ghost,
  Gem,
  Sprout,
  Hand,
};

export default function CollectionsHubPage() {
  const breadcrumbsJsonLd = generateBreadcrumbsJsonLd([
    { name: "Accueil", url: BUSINESS_CONFIG.siteUrl },
    { name: "Boutique", url: `${BUSINESS_CONFIG.siteUrl}/boutique` },
    { name: "Collections", url: `${BUSINESS_CONFIG.siteUrl}/collections` },
  ]);

  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col justify-between selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbsJsonLd) }}
      />

      <Header variant="home-light" />

      {/* Un seul bandeau de couleur en haut de page */}
      <section className="w-full bg-[#FFD23F] border-b-2 border-[#0D0D0D] pt-24 sm:pt-28 pb-8 sm:pb-10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <nav
            aria-label="Fil d'Ariane"
            className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D]/75 mb-4 select-none"
          >
            <Link href="/" className="hover:text-[#0D0D0D] transition-colors">
              Accueil
            </Link>
            <span>/</span>
            <Link href="/boutique" className="hover:text-[#0D0D0D] transition-colors">
              Boutique
            </Link>
            <span>/</span>
            <span className="text-[#0D0D0D]">Collections</span>
          </nav>

          <h1 className="font-be-vietnam font-black uppercase text-3xl sm:text-5xl lg:text-6xl leading-[0.95] tracking-[-0.03em] text-[#0D0D0D]">
            Les collections Spoolio
          </h1>
          <p className="mt-3 text-sm sm:text-base font-bold text-[#0D0D0D] max-w-2xl">
            Au-delà des 4 univers d&apos;atelier, nos créations se déclinent en séries thématiques transversales : capsules sombres, exploration haptique, robots rétros ou trompe-l&apos;œil matériels.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-12 pt-10 pb-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-12">
          {COLLECTIONS_LIST.map((col, idx) => {
            const IconComponent = (col.iconName && ICONS_MAP[col.iconName]) || Layers;
            const editorial = COLLECTION_EDITORIAL_CONFIG[col.id];
            const tileBg = ["#FFFFFF", "#7CC6FF", "#FFD23F", "#FFF8EC"][idx % 4];

            return (
              <Link
                key={col.id}
                href={col.href}
                className="group flex flex-col justify-between p-5 border-2 border-[#0D0D0D] transition-transform duration-150 motion-safe:hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
                style={{ backgroundColor: tileBg, color: "#0D0D0D" }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="w-10 h-10 bg-white border-2 border-[#0D0D0D] flex items-center justify-center">
                      <IconComponent className="w-5 h-5 text-[#0D0D0D]" />
                    </div>
                    {col.badge && (
                      <span
                        className="no-invert text-[10px] font-black uppercase tracking-[0.06em] px-2 py-0.5 bg-[#0D0D0D] text-[#FFF8EC]"
                        style={{ color: "#FFF8EC" }}
                      >
                        {col.badge}
                      </span>
                    )}
                  </div>

                  <span className="text-[10px] font-black uppercase tracking-[0.06em] text-[#0D0D0D]/75 block mb-1">
                    {editorial?.tagline || "Série atelier"}
                  </span>

                  <h2 className="text-lg font-black uppercase leading-tight tracking-[-0.02em] text-[#0D0D0D] mb-2">
                    {col.label}
                  </h2>

                  <p className="text-xs font-semibold text-[#0D0D0D]/85 line-clamp-3 leading-relaxed mb-4">
                    {editorial?.subtitle || col.tagline}
                  </p>
                </div>

                <div className="pt-3 border-t-2 border-[#0D0D0D]/20 flex items-center justify-between text-xs font-black uppercase tracking-[0.05em] text-[#0D0D0D] mt-auto">
                  <span>Découvrir</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </Link>
            );
          })}
        </div>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
