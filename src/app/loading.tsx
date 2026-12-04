import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function RootLoading() {
  return (
    <div className="min-h-screen bg-[#FAF9F6] text-zinc-900 font-sans flex flex-col justify-between selection:bg-[#FF5500] selection:text-white">
      <Header />

      <main className="flex-1 flex flex-col items-center justify-center px-6 pt-28 pb-20 min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="relative w-10 h-10 flex items-center justify-center">
            <span className="absolute inset-0 rounded-full border-2 border-[#E4E4E0]" />
            <span className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#FF5500] animate-spin" />
          </div>
          <p className="text-xs font-mono uppercase tracking-[0.18em] text-zinc-400">
            Chargement…
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}

