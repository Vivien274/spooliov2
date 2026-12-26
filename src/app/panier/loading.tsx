import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function PanierLoading() {
  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col justify-between overflow-x-clip">
      <Header variant="home-light" />

      <main
        className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-28 sm:pt-32 pb-16 flex-1"
        aria-busy="true"
        aria-label="Chargement du panier"
      >
        <div className="h-11 w-56 bg-white border-2 border-[#0D0D0D] motion-safe:animate-pulse mb-8" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Colonne gauche : articles sans cadre blanc */}
          <div className="lg:col-span-7 divide-y border-t-2 border-b-2 border-[#0D0D0D] divide-[#0D0D0D]">
            {[0, 1].map((i) => (
              <div key={i} className="py-5 flex gap-4 items-center">
                <div className="w-[72px] h-[72px] bg-white border-2 border-[#0D0D0D] motion-safe:animate-pulse shrink-0" />
                <div className="flex-1 space-y-2.5">
                  <div className="h-5 w-2/3 bg-white border border-[#0D0D0D] motion-safe:animate-pulse" />
                  <div className="h-4 w-1/3 bg-white border border-[#0D0D0D]/60 motion-safe:animate-pulse" />
                </div>
                <div className="h-8 w-20 bg-white border-2 border-[#0D0D0D] motion-safe:animate-pulse" />
              </div>
            ))}
          </div>

          {/* Colonne droite : un seul cadre récapitulatif */}
          <div className="lg:col-span-5 bg-white border-2 border-[#0D0D0D] p-6 space-y-5">
            <div className="h-5 w-40 bg-[#FFF8EC] border border-[#0D0D0D] motion-safe:animate-pulse" />
            <div className="space-y-2.5">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-12 w-full bg-[#FFF8EC] border-2 border-[#0D0D0D] motion-safe:animate-pulse"
                />
              ))}
            </div>
            <div className="pt-4 border-t-2 border-[#0D0D0D] space-y-3">
              <div className="h-5 w-full bg-[#FFF8EC] motion-safe:animate-pulse" />
              <div className="h-14 w-full bg-[#FF5500] border-2 border-[#0D0D0D] motion-safe:animate-pulse" />
            </div>
          </div>
        </div>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
