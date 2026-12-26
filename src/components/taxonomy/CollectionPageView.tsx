"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { NbLinkButton } from "@/components/ui/nb";
import type { CollectionPageData } from "@/services/collectionService";
import { ArrowRight } from "lucide-react";

interface CollectionPageViewProps {
  data: CollectionPageData;
}

export default function CollectionPageView({ data }: CollectionPageViewProps) {
  const { collection, siblingCollections, products, productContextMap } = data;

  const [sortBy, setSortBy] = useState<"default" | "price-asc" | "price-desc" | "name-asc">("default");

  const sortedProducts = useMemo(() => {
    const list = [...products];
    if (sortBy === "price-asc") {
      list.sort((a, b) => parseFloat(a.price || "0") - parseFloat(b.price || "0"));
    } else if (sortBy === "price-desc") {
      list.sort((a, b) => parseFloat(b.price || "0") - parseFloat(a.price || "0"));
    } else if (sortBy === "name-asc") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [products, sortBy]);

  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col justify-between selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      <Header variant="home-light" />

      <section className="w-full bg-[#FFD23F] border-b-2 border-[#0D0D0D] pt-24 sm:pt-28 pb-8 sm:pb-10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <nav
              aria-label="Fil d'Ariane"
              className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D]/75 select-none overflow-x-auto no-scrollbar"
            >
              <Link href="/" className="hover:text-[#0D0D0D] transition-colors shrink-0">
                Accueil
              </Link>
              <span>/</span>
              <Link href="/boutique" className="hover:text-[#0D0D0D] transition-colors shrink-0">
                Boutique
              </Link>
              <span>/</span>
              <Link href="/collections" className="hover:text-[#0D0D0D] transition-colors shrink-0">
                Collections
              </Link>
              <span>/</span>
              <span className="text-[#0D0D0D] shrink-0">{collection.name}</span>
            </nav>

            <Link
              href="/boutique"
              className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-[0.04em] text-[#0D0D0D] hover:underline shrink-0"
            >
              <span>Toute la boutique</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          <h1 className="font-be-vietnam font-black uppercase text-3xl sm:text-5xl lg:text-6xl leading-[0.95] tracking-[-0.03em] text-[#0D0D0D]">
            {collection.name}
          </h1>
          {(collection.editorialSubtitle || collection.editorialDescription) && (
            <p className="mt-3 text-sm sm:text-base font-bold text-[#0D0D0D] max-w-2xl">
              {collection.editorialSubtitle || collection.editorialDescription}
            </p>
          )}
          <p className="mt-4 text-xs font-black uppercase tracking-[0.05em] text-[#0D0D0D]">
            {products.length} pièce{products.length > 1 ? "s" : ""} · Atelier Comines
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-12 pt-8 pb-16">
        {siblingCollections.length > 1 && (
          <nav className="mb-8" aria-label="Autres collections">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D]/75">
                Collections Spoolio
              </span>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 no-scrollbar">
              {siblingCollections.map((sib) => {
                const isCurrent = sib.slug === collection.slug;
                return (
                  <Link
                    key={sib.id}
                    href={sib.url}
                    className={`px-3.5 py-2 text-xs font-black uppercase tracking-[0.04em] transition-colors whitespace-nowrap shrink-0 border-2 border-[#0D0D0D] flex items-center gap-2 ${
                      isCurrent
                        ? "no-invert bg-[#0D0D0D] text-[#FFF8EC]"
                        : "bg-white text-[#0D0D0D] hover:bg-[#FFD23F]"
                    }`}
                    style={isCurrent ? { color: "#FFF8EC" } : undefined}
                  >
                    <span>{sib.name}</span>
                    {sib.productCount > 0 && (
                      <span
                        className={`text-[10px] font-black px-1.5 py-0.5 border ${
                          isCurrent
                            ? "border-[#FFF8EC]/40 text-[#FFF8EC]"
                            : "border-[#0D0D0D] bg-[#FFF8EC] text-[#0D0D0D]"
                        }`}
                      >
                        {sib.productCount}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </nav>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 py-3 mb-6 border-b-2 border-[#0D0D0D]">
          <div className="text-xs font-black uppercase tracking-[0.05em] text-[#0D0D0D]">
            Affichage de {sortedProducts.length} pièce{sortedProducts.length > 1 ? "s" : ""}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="collection-sort-select" className="text-xs font-black uppercase tracking-[0.05em] text-[#0D0D0D] hidden sm:inline">
              Tri :
            </label>
            <select
              id="collection-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="nb-field h-12 min-h-[48px] text-base font-bold bg-white border-2 border-[#0D0D0D] px-3.5 text-[#0D0D0D] cursor-pointer"
            >
              <option value="default">Ordre catalogue</option>
              <option value="price-asc">Prix croissant</option>
              <option value="price-desc">Prix décroissant</option>
              <option value="name-asc">Nom (A-Z)</option>
            </select>
          </div>
        </div>

        {sortedProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6 mb-12">
            {sortedProducts.map((p, index) => {
              const ctx = productContextMap[p.id];
              return (
                <div key={p.id} className="h-full flex flex-col">
                  {ctx?.universeName && (
                    <div className="text-[11px] font-black uppercase tracking-[0.04em] text-[#0D0D0D]/70 mb-1 truncate">
                      {ctx.universeName} {ctx.categoryName ? `· ${ctx.categoryName}` : ""}
                    </div>
                  )}
                  <div className="flex-1">
                    <ProductCard product={p} priority={index < 4} />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-16 flex flex-col items-center justify-center gap-4 bg-white border-2 border-[#0D0D0D] max-w-lg mx-auto text-center my-8 px-6">
            <h3 className="text-lg font-black uppercase text-[#0D0D0D]">
              Cette collection sera bientôt disponible
            </h3>
            <p className="text-sm text-[#0D0D0D]/80 max-w-sm leading-relaxed font-medium">
              Les pièces de la collection {collection.name} sont actuellement en cours de préparation dans notre atelier.
            </p>
            <NbLinkButton href="/boutique" variant="black" size="md">
              Découvrir la boutique
            </NbLinkButton>
          </div>
        )}

        <section className="mt-16 pt-8 border-t-2 border-[#0D0D0D] text-center max-w-xl mx-auto">
          <p className="text-xs font-black text-[#0D0D0D] uppercase tracking-[0.08em] mb-2">
            Sélection Spoolio · Atelier Comines
          </p>
          <p className="text-sm text-[#0D0D0D]/80 font-medium leading-relaxed">
            Chaque pièce de la collection <strong>{collection.name}</strong> répond à une direction artistique précise, conçue et fabriquée dans notre atelier à Comines.
          </p>
          <div className="mt-4 flex items-center justify-center gap-4 text-xs font-black uppercase tracking-[0.05em]">
            <Link
              href="/boutique"
              className="text-[#0D0D0D] hover:text-[#FF5500] transition-colors"
            >
              Voir tout le catalogue boutique →
            </Link>
          </div>
        </section>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
