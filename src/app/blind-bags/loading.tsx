import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function BlindBagsLoading() {
  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col justify-between overflow-x-clip">
      <Header variant="home-light" />

      <section className="w-full bg-[#FF5500] border-b-2 border-[#0D0D0D] pt-24 sm:pt-28 pb-8 sm:pb-10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 space-y-3">
          <div className="h-12 w-80 max-w-full bg-[#FFF8EC] border-2 border-[#0D0D0D] motion-safe:animate-pulse" />
          <div className="h-5 w-96 max-w-full bg-[#FFF8EC]/80 border-2 border-[#0D0D0D] motion-safe:animate-pulse" />
        </div>
      </section>

      <main
        className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-10 pb-16 flex-1 space-y-10"
        aria-busy="true"
        aria-label="Chargement des Blind Bags"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="bg-white border-2 border-[#0D0D0D] flex flex-col justify-between"
            >
              <div className="aspect-[4/3] bg-[#FFF8EC] border-b-2 border-[#0D0D0D] motion-safe:animate-pulse" />
              <div className="p-5 space-y-3">
                <div className="h-6 bg-[#FFF8EC] border border-[#0D0D0D] w-2/3 motion-safe:animate-pulse" />
                <div className="h-4 bg-[#FFF8EC] w-full motion-safe:animate-pulse" />
                <div className="pt-4 border-t-2 border-[#0D0D0D] flex items-center justify-between">
                  <div className="h-6 w-20 bg-[#FFD23F] border border-[#0D0D0D] motion-safe:animate-pulse" />
                  <div className="h-10 w-28 bg-[#0D0D0D] motion-safe:animate-pulse" />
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
