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

      <main className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-28 lg:pt-32 pb-16 flex-1">
        <div className="mb-8 space-y-3">
          <div className="inline-block px-3 py-1 bg-[#FFD23F] border-2 border-[#0D0D0D] text-[#0D0D0D] text-xs font-black uppercase tracking-[0.06em]">
            {badge || "Catalogue Spoolio"}
          </div>
          <div className="h-12 w-80 max-w-full bg-white border-2 border-[#0D0D0D] animate-pulse" />
          <div className="h-5 w-[460px] max-w-full bg-white border-2 border-[#0D0D0D]/40 animate-pulse" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {Array.from({ length: itemCount }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-col bg-white border-2 border-[#0D0D0D]"
            >
              <div className="w-full aspect-square bg-[#FFF8EC] border-b-2 border-[#0D0D0D] animate-pulse" />
              <div className="p-4 space-y-3">
                <div className="h-4 bg-[#FFF8EC] border border-[#0D0D0D]/30 w-5/6 animate-pulse" />
                <div className="h-4 bg-[#FFF8EC] border border-[#0D0D0D]/30 w-1/2 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
