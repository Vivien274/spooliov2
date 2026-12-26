import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function ProductLoading() {
  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col justify-between overflow-x-clip">
      <Header variant="home-light" />

      <main
        className="flex-1 w-full pt-20 md:pt-24"
        aria-busy="true"
        aria-label="Chargement de la fiche produit"
      >
        {/* Bloc achat 50/50 fidèle à la fiche produit */}
        <div className="grid grid-cols-1 lg:grid-cols-2 border-b-2 border-[#0D0D0D]">
          {/* Colonne gauche : photo collée au bord */}
          <div className="border-b-2 lg:border-b-0 lg:border-r-2 border-[#0D0D0D] bg-white">
            <div className="w-full aspect-square bg-[#FFF8EC] border-b-2 border-[#0D0D0D] motion-safe:animate-pulse" />
            <div className="p-4 flex items-center gap-3">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="w-16 h-16 bg-[#FFF8EC] border-2 border-[#0D0D0D] motion-safe:animate-pulse"
                />
              ))}
            </div>
          </div>

          {/* Colonne droite : titre, prix, options, bouton noir */}
          <div className="p-6 sm:p-8 lg:p-12 flex flex-col gap-6 bg-[#FFF8EC]">
            <div className="h-4 w-48 bg-white border-2 border-[#0D0D0D] motion-safe:animate-pulse" />
            <div className="space-y-2.5">
              <div className="h-10 sm:h-12 bg-white border-2 border-[#0D0D0D] w-5/6 motion-safe:animate-pulse" />
              <div className="h-10 sm:h-12 bg-white border-2 border-[#0D0D0D] w-3/5 motion-safe:animate-pulse" />
            </div>
            <div className="h-9 w-32 bg-[#FFD23F] border-2 border-[#0D0D0D] motion-safe:animate-pulse" />
            <div className="h-5 w-4/5 bg-white border-2 border-[#0D0D0D] motion-safe:animate-pulse" />

            <div className="pt-4 border-t-2 border-[#0D0D0D] space-y-3">
              <div className="h-4 w-40 bg-white border border-[#0D0D0D] motion-safe:animate-pulse" />
              <div className="flex items-center gap-2">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="w-10 h-10 bg-white border-2 border-[#0D0D0D] motion-safe:animate-pulse"
                  />
                ))}
              </div>
            </div>

            <div className="h-14 w-full bg-[#0D0D0D] motion-safe:animate-pulse" />

            <div className="space-y-2 pt-2">
              <div className="h-4 w-64 bg-white border border-[#0D0D0D]/50 motion-safe:animate-pulse" />
              <div className="h-4 w-52 bg-white border border-[#0D0D0D]/50 motion-safe:animate-pulse" />
              <div className="h-4 w-44 bg-white border border-[#0D0D0D]/50 motion-safe:animate-pulse" />
            </div>
          </div>
        </div>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
