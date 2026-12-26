"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Search, Home } from "lucide-react";
import { NbButton } from "@/components/ui/nb";

export default function NotFound() {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchError, setSearchError] = useState<string | null>(null);
  const router = useRouter();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSearchError("Entre un mot-clé pour lancer la recherche.");
      return;
    }
    setSearchError(null);
    router.push(`/boutique?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col justify-between selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      <Header variant="home-light" />

      <main className="flex-1 max-w-3xl w-full mx-auto px-5 sm:px-8 pt-28 lg:pt-36 pb-20 flex flex-col items-center justify-center text-center gap-6">
        <span className="px-3 py-1 bg-[#FFD23F] border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.08em] text-[#0D0D0D]">
          Erreur 404
        </span>

        <h1 className="text-7xl sm:text-9xl font-black uppercase leading-none tracking-[-0.04em] text-[#0D0D0D]">
          404
        </h1>

        <div className="space-y-2 max-w-lg">
          <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-[-0.025em] text-[#0D0D0D] leading-tight">
            Cette page s&apos;est fait la malle.
          </h2>
          <p className="text-sm sm:text-base font-medium text-[#0D0D0D]/80 leading-relaxed">
            Soit elle n&apos;a jamais existé, soit quelqu&apos;un l&apos;a glissée dans un Blind Bag.
            Dans le doute, on te ramène à l&apos;accueil.
          </p>
        </div>

        <div className="w-full max-w-lg bg-white border-2 border-[#0D0D0D] p-5 sm:p-6 flex flex-col gap-4">
          <form onSubmit={handleSearchSubmit} noValidate className="flex flex-col gap-2 text-left">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1 flex items-center">
                <Search className="w-4 h-4 text-[#0D0D0D] absolute left-3.5 pointer-events-none" aria-hidden="true" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (searchError) setSearchError(null);
                  }}
                  placeholder="Que cherches-tu ? (ex: clicker, vase...)"
                  aria-label="Rechercher un objet"
                  aria-invalid={searchError ? true : undefined}
                  className="nb-field w-full h-12 min-h-[48px] pl-10 pr-4 bg-white border-2 border-[#0D0D0D] text-base font-semibold text-[#0D0D0D] placeholder:text-[#0D0D0D]/50"
                />
              </div>
              <NbButton type="submit" variant="black" size="md" className="shrink-0">
                Rechercher
              </NbButton>
            </div>
            {searchError && (
              <p
                role="alert"
                className="text-xs font-black text-[#0D0D0D] bg-[#FFD23F] border-2 border-[#0D0D0D] px-2.5 py-1"
              >
                {searchError}
              </p>
            )}
          </form>

          <Link
            href="/"
            className="w-full h-12 bg-[#FF5500] hover:bg-[#0D0D0D] text-[#0D0D0D] hover:text-[#FFF8EC] border-2 border-[#0D0D0D] font-black text-xs sm:text-sm tracking-[0.05em] uppercase transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>Retour à l&apos;accueil</span>
          </Link>

          <div className="pt-2 border-t-2 border-[#0D0D0D] flex flex-wrap items-center justify-center gap-2 text-xs">
            <Link
              href="/boutique"
              className="px-3 py-1.5 border-2 border-[#0D0D0D] bg-[#FFF8EC] hover:bg-[#FFD23F] text-[#0D0D0D] text-[11px] font-black uppercase transition-colors"
            >
              Boutique
            </Link>
            <Link
              href="/boussole-sensorielle"
              className="px-3 py-1.5 border-2 border-[#0D0D0D] bg-[#FFF8EC] hover:bg-[#FFD23F] text-[#0D0D0D] text-[11px] font-black uppercase transition-colors"
            >
              Boussole
            </Link>
            <Link
              href="/faq"
              className="px-3 py-1.5 border-2 border-[#0D0D0D] bg-[#FFF8EC] hover:bg-[#FFD23F] text-[#0D0D0D] text-[11px] font-black uppercase transition-colors"
            >
              FAQ
            </Link>
            <Link
              href="/contact"
              className="px-3 py-1.5 border-2 border-[#0D0D0D] bg-[#FFF8EC] hover:bg-[#FFD23F] text-[#0D0D0D] text-[11px] font-black uppercase transition-colors"
            >
              Contact
            </Link>
          </div>
        </div>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
