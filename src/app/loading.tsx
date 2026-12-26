import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function RootLoading() {
  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col justify-between overflow-x-clip">
      <Header variant="home-light" />

      <main
        className="flex-1 flex flex-col items-center justify-center px-5 pt-28 pb-20 min-h-[60vh]"
        aria-busy="true"
        aria-label="Chargement en cours"
      >
        <div className="bg-white border-2 border-[#0D0D0D] px-8 py-6 flex flex-col items-center gap-4">
          <div className="flex items-center gap-2" aria-hidden="true">
            <span className="w-4 h-4 bg-[#FF5500] border-2 border-[#0D0D0D] motion-safe:animate-pulse" />
            <span className="w-4 h-4 bg-[#FFD23F] border-2 border-[#0D0D0D] motion-safe:animate-pulse" />
            <span className="w-4 h-4 bg-[#7CC6FF] border-2 border-[#0D0D0D] motion-safe:animate-pulse" />
          </div>
          <p className="text-xs font-black uppercase tracking-[0.12em] text-[#0D0D0D]">
            Chargement…
          </p>
        </div>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
