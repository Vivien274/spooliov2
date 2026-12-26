import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function TrouveurDeCadeauLoading() {
  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col justify-between overflow-x-clip">
      <Header variant="home-light" />

      <section className="w-full bg-[#FFD23F] border-b-2 border-[#0D0D0D] pt-24 sm:pt-28 pb-8 sm:pb-10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 space-y-3">
          <div className="h-12 w-80 max-w-full bg-white border-2 border-[#0D0D0D] motion-safe:animate-pulse" />
          <div className="h-5 w-96 max-w-full bg-white/80 border-2 border-[#0D0D0D] motion-safe:animate-pulse" />
        </div>
      </section>

      <main
        className="w-full max-w-3xl mx-auto px-5 sm:px-8 pt-10 pb-16 flex-1"
        aria-busy="true"
        aria-label="Chargement du guide cadeau"
      >
        <div className="w-full bg-white border-2 border-[#0D0D0D] p-6 sm:p-8 flex flex-col gap-6">
          <div className="h-6 w-3/4 bg-[#FFF8EC] border border-[#0D0D0D] motion-safe:animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-14 bg-[#FFF8EC] border-2 border-[#0D0D0D] motion-safe:animate-pulse"
              />
            ))}
          </div>
          <div className="pt-4 border-t-2 border-[#0D0D0D] flex justify-between items-center">
            <div className="h-11 w-28 bg-[#FFF8EC] border-2 border-[#0D0D0D] motion-safe:animate-pulse" />
            <div className="h-11 w-32 bg-[#0D0D0D] motion-safe:animate-pulse" />
          </div>
        </div>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
