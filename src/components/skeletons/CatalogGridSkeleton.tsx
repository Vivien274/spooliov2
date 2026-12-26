import Header from "@/components/Header";
import Footer from "@/components/Footer";

interface CatalogGridSkeletonProps {
  title?: string;
  badge?: string;
  itemCount?: number;
}

export default function CatalogGridSkeleton({
  badge,
  itemCount = 8,
}: CatalogGridSkeletonProps) {
  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col justify-between overflow-x-clip">
      <Header variant="home-light" />

      {/* Bandeau de tête cohérent avec Boutique / Univers / Collections */}
      <section className="w-full bg-[#FFD23F] border-b-2 border-[#0D0D0D] pt-24 sm:pt-28 pb-8 sm:pb-10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 space-y-3">
          <span className="inline-block px-3 py-1 bg-white border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D]">
            {badge || "Catalogue Spoolio"}
          </span>
          <div className="h-12 sm:h-14 w-80 max-w-full bg-[#FFF8EC] border-2 border-[#0D0D0D] motion-safe:animate-pulse" />
          <div className="h-5 w-[420px] max-w-full bg-[#FFF8EC]/80 border-2 border-[#0D0D0D] motion-safe:animate-pulse" />
        </div>
      </section>

      <main
        className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-8 pb-16 flex-1"
        aria-busy="true"
        aria-label="Chargement du catalogue"
      >
        {/* Barre de filtres */}
        <div className="flex flex-wrap items-center gap-2.5 pb-6 mb-6 border-b-2 border-[#0D0D0D]">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-10 w-28 bg-white border-2 border-[#0D0D0D] motion-safe:animate-pulse"
            />
          ))}
        </div>

        {/* Grille produits */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {Array.from({ length: itemCount }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-col bg-white border-2 border-[#0D0D0D]"
            >
              <div className="w-full aspect-square bg-[#FFF8EC] border-b-2 border-[#0D0D0D] motion-safe:animate-pulse" />
              <div className="p-4 space-y-3">
                <div className="h-4 bg-[#FFF8EC] border border-[#0D0D0D]/40 w-5/6 motion-safe:animate-pulse" />
                <div className="flex items-center justify-between pt-2 border-t-2 border-[#0D0D0D]">
                  <div className="h-5 w-16 bg-[#FFD23F] border border-[#0D0D0D] motion-safe:animate-pulse" />
                  <div className="h-5 w-10 bg-[#0D0D0D] motion-safe:animate-pulse" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
