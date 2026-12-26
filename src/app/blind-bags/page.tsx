import type { Metadata } from "next";
import dynamic from "next/dynamic";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { BUSINESS_CONFIG } from "@/lib/businessConfig";
import { Sparkles, Leaf, MapPin, HelpCircle } from "lucide-react";

// Dynamic import for interactive configurator component
const MysteryPackConfigurator = dynamic(
  () => import("@/components/MysteryPackConfigurator"),
  {
    loading: () => (
      <div className="w-full max-w-6xl mx-auto h-[540px] rounded-3xl bg-white border border-[#E4E4E0] animate-pulse flex items-center justify-center text-zinc-400 font-mono text-sm">
        Chargement du configurateur Spoolio...
      </div>
    ),
  }
);

export const metadata: Metadata = {
  metadataBase: new URL(BUSINESS_CONFIG.siteUrl),
  title: "Blind Bags & Pochettes Mystères 3D — Spoolio",
  description:
    "Composez votre Blind Bag ou pochette mystère sur-mesure d'objets tactiles, créatures et curiosités 3D imprimées à Comines en PLA végétal biosourcé.",
  alternates: {
    canonical: `${BUSINESS_CONFIG.siteUrl}/blind-bags`,
  },
  openGraph: {
    title: "Blind Bags 3D & Pochettes Mystères — Spoolio",
    description:
      "Dosez vos objets préférés ou tentez le tirage aléatoire dans un packaging kraft soigné.",
    url: `${BUSINESS_CONFIG.siteUrl}/blind-bags`,
    siteName: BUSINESS_CONFIG.name,
    locale: "fr_FR",
    type: "website",
  },
};

export default function BlindBagsPage() {
  return (
    <div className="relative min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col items-center selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      <Header variant="home-light" />

      {/* Un seul bandeau de couleur en haut de page */}
      <section className="w-full bg-[#7CC6FF] border-b-2 border-[#0D0D0D] pt-24 sm:pt-28 pb-8 sm:pb-10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <h1 className="font-be-vietnam font-black uppercase text-3xl sm:text-5xl lg:text-6xl leading-[0.95] tracking-[-0.03em] text-[#0D0D0D]">
            Blind Bags 3D
          </h1>
          <p className="mt-3 text-sm sm:text-base font-bold text-[#0D0D0D] max-w-2xl">
            Compose ta pochette surprise kraft d&apos;objets tactiles, créatures et curiosités d&apos;atelier 3D. Sélectionne ton format, dose tes univers préférés ou tente le tirage aléatoire !
          </p>
        </div>
      </section>

      <main className="w-full max-w-[1440px] px-5 sm:px-8 lg:px-12 pt-10 pb-16 relative z-10 flex flex-col items-center">
        <MysteryPackConfigurator className="w-full mb-12" />

        <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-4 pt-8 border-t-2 border-[#0D0D0D] mb-10">
          <div className="p-6 bg-white border-2 border-[#0D0D0D] flex flex-col items-start gap-2">
            <Leaf className="w-5 h-5 text-[#0D0D0D]" aria-hidden="true" />
            <span className="text-sm font-black text-[#0D0D0D] uppercase tracking-[0.04em]">
              Matière biosourcée
            </span>
            <span className="text-xs font-medium text-[#0D0D0D]/80 leading-relaxed">
              Imprimé à partir de PLA d&apos;origine végétale issu d&apos;amidon de maïs, sans pétrole.
            </span>
          </div>

          <div className="p-6 bg-white border-2 border-[#0D0D0D] flex flex-col items-start gap-2">
            <Sparkles className="w-5 h-5 text-[#0D0D0D]" aria-hidden="true" />
            <span className="text-sm font-black text-[#0D0D0D] uppercase tracking-[0.04em]">
              Sélection sur-mesure
            </span>
            <span className="text-xs font-medium text-[#0D0D0D]/80 leading-relaxed">
              Dose librement tes créatures, mécanismes tactiles et accessoires selon tes envies.
            </span>
          </div>

          <div className="p-6 bg-white border-2 border-[#0D0D0D] flex flex-col items-start gap-2">
            <MapPin className="w-5 h-5 text-[#0D0D0D]" aria-hidden="true" />
            <span className="text-sm font-black text-[#0D0D0D] uppercase tracking-[0.04em]">
              Atelier français (59560)
            </span>
            <span className="text-xs font-medium text-[#0D0D0D]/80 leading-relaxed">
              Fabrication artisanale &amp; conditionnement soigné dans notre atelier à Comines.
            </span>
          </div>
        </div>

        <div className="w-full bg-white border-2 border-[#0D0D0D] p-6 sm:p-8 flex flex-col gap-3">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-5 h-5 text-[#0D0D0D]" aria-hidden="true" />
            <h2 className="text-base sm:text-lg font-black text-[#0D0D0D] uppercase tracking-[-0.01em]">
              Comment fonctionnent les Blind Bags Spoolio ?
            </h2>
          </div>
          <p className="text-xs sm:text-sm font-medium text-[#0D0D0D]/85 leading-relaxed">
            Chaque sachet est scellé individuellement à la main dans du papier kraft opaque. Les objets à l&apos;intérieur sont sélectionnés avec soin parmi nos collections permanentes et nos séries limitées d&apos;atelier selon les proportions que tu as choisies (ou au hasard complet). Couleurs, variantes et finitions restent une surprise jusqu&apos;à l&apos;ouverture !
          </p>
        </div>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
