import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function DropsLoading() {
  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col justify-between overflow-x-clip">
      <Header variant="home-light" />

      <section className="w-full bg-[#FF5500] border-b-2 border-[#0D0D0D] pt-24 sm:pt-28 pb-8 sm:pb-10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 space-y-3">
          <div className="h-4 w-32 bg-[#FFF8EC] border border-[#0D0D0D] motion-safe:animate-pulse" />
          <div className="h-12 sm:h-14 w-80 max-w-full bg-[#FFF8EC] border-2 border-[#0D0D0D] motion-safe:animate-pulse" />
          <div className="h-5 w-[440px] max-w-full bg-[#FFF8EC]/80 border-2 border-[#0D0D0D] motion-safe:animate-pulse" />
        </div>
      </section>

      <main
        className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-10 pb-20 flex-1 space-y-10"
        aria-busy="true"
        aria-label="Chargement des drops"
      >
        {/* Drop à la une */}
        <div className="bg-white border-2 border-[#0D0D0D] grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 p-6 sm:p-10 space-y-5">
            <div className="h-6 w-32 bg-[#FFD23F] border-2 border-[#0D0D0D] motion-safe:animate-pulse" />
            <div className="h-12 w-3/4 bg-[#FFF8EC] border-2 border-[#0D0D0D] motion-safe:animate-pulse" />
            <div className="h-5 w-full bg-[#FFF8EC] motion-safe:animate-pulse" />
            <div className="h-14 w-64 bg-[#0D0D0D] motion-safe:animate-pulse" />
          </div>
          <div className="lg:col-span-5 min-h-[260px] lg:min-h-[380px] bg-[#FFF8EC] border-t-2 lg:border-t-0 lg:border-l-2 border-[#0D0D0D] motion-safe:animate-pulse" />
        </div>

        {/* Archives */}
        <div className="grid grid-cols-1 gap-6">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="bg-white border-2 border-[#0D0D0D] grid grid-cols-1 lg:grid-cols-12"
            >
              <div className="lg:col-span-7 p-6 sm:p-8 space-y-4">
                <div className="h-5 w-28 bg-[#FFF8EC] border border-[#0D0D0D] motion-safe:animate-pulse" />
                <div className="h-8 w-2/3 bg-[#FFF8EC] border border-[#0D0D0D] motion-safe:animate-pulse" />
                <div className="h-4 w-5/6 bg-[#FFF8EC] motion-safe:animate-pulse" />
              </div>
              <div className="lg:col-span-5 min-h-[200px] bg-[#FFF8EC] border-t-2 lg:border-t-0 lg:border-l-2 border-[#0D0D0D] motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
