"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import type { CategoryPageData } from "@/services/categoryService";
import {
  ArrowLeft,
  ArrowRight,
  Boxes,
  RotateCcw,
  Compass,
} from "lucide-react";

interface CategoryPageViewProps {
  data: CategoryPageData;
}

export default function CategoryPageView({ data }: CategoryPageViewProps) {
  const { category, universe, siblingCategories, products } = data;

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

      {/* Un seul bandeau de couleur en haut de page */}
      <section className="w-full bg-[#7CC6FF] border-b-2 border-[#0D0D0D] pt-24 sm:pt-28 pb-8 sm:pb-10">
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
              <Link
                href={`/${universe.slug}`}
                className="hover:text-[#0D0D0D] transition-colors shrink-0"
              >
                {universe.name}
              </Link>
              <span>/</span>
              <span className="text-[#0D0D0D] shrink-0">{category.name}</span>
            </nav>

            <Link
              href={`/${universe.slug}`}
              className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-[0.04em] text-[#0D0D0D] hover:underline shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Univers {universe.name}</span>
            </Link>
          </div>

          <h1 className="font-be-vietnam font-black uppercase text-3xl sm:text-5xl lg:text-6xl leading-[0.95] tracking-[-0.03em] text-[#0D0D0D]">
            {category.name}
          </h1>
          {(category.editorialSubtitle || category.editorialDescription) && (
            <p className="mt-3 text-sm sm:text-base font-bold text-[#0D0D0D] max-w-2xl">
              {category.editorialSubtitle || category.editorialDescription}
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-black uppercase tracking-[0.05em] text-[#0D0D0D]">
            <span>
              {products.length} pièce{products.length > 1 ? "s" : ""}
            </span>
            <span>·</span>
            <span>{universe.name}</span>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-12 pt-8 pb-16">

        {/* 3. NAVIGATION CONTEXTUELLE (Catégories du même univers) */}
        {siblingCategories.length > 1 && (
          <nav className="mb-8" aria-label="Catégories du même univers">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-mono uppercase tracking-wider text-zinc-500 font-semibold">
                Dans l'univers {universe.name} :
              </span>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 no-scrollbar">
              {/* Lien vers tout l'univers */}
              <Link
                href={`/${universe.slug}`}
                className="px-3 py-1.5 rounded-xl text-xs font-medium bg-white text-zinc-600 border border-[#E4E4E0] hover:border-zinc-300 hover:bg-[#FAF9F6] transition-all whitespace-nowrap shrink-0"
              >
                <span>Tout l'univers</span>
              </Link>

              {/* Chips des catégories sœurs */}
              {siblingCategories.map((sib) => {
                const isCurrent = sib.slug === category.slug;
                return (
                  <Link
                    key={sib.id}
                    href={sib.url}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap shrink-0 border flex items-center gap-1.5 ${
                      isCurrent
                        ? "bg-zinc-900 text-white border-zinc-900 shadow-xs"
                        : "bg-white text-zinc-700 border-[#E4E4E0] hover:border-zinc-300 hover:bg-[#FAF9F6]"
                    }`}
                  >
                    <span>{sib.name}</span>
                    {sib.productCount > 0 && (
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                          isCurrent
                            ? "bg-zinc-800 text-zinc-300"
                            : "bg-zinc-100 text-zinc-500"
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

        {/* 4. BARRE DE TRI & RÉSULTATS */}
        <div className="flex items-center justify-between gap-4 py-3 mb-6 border-b border-[#E4E4E0]/60">
          <div className="text-xs font-mono text-zinc-500">
            <span>
              Affichage de <strong className="text-zinc-900">{sortedProducts.length}</strong> pièce
              {sortedProducts.length > 1 ? "s" : ""}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="category-sort-select" className="text-xs font-mono text-zinc-500 hidden sm:inline">
              Tri :
            </label>
            <select
              id="category-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="text-xs font-mono bg-white border border-[#E4E4E0] rounded-lg px-2.5 py-1.5 text-zinc-800 focus:outline-none focus:border-[#FF5500] cursor-pointer"
            >
              <option value="default">Ordre catalogue</option>
              <option value="price-asc">Prix croissant</option>
              <option value="price-desc">Prix décroissant</option>
              <option value="name-asc">Nom (A-Z)</option>
            </select>
          </div>
        </div>

        {/* 5. GRILLE PRODUITS */}
        {sortedProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6 mb-12">
            {sortedProducts.map((p, index) => (
              <div key={p.id} className="h-full">
                <ProductCard product={p} priority={index < 4} />
              </div>
            ))}
          </div>
        ) : (
          /* 6. ÉTAT VIDE */
          <div className="py-20 flex flex-col items-center justify-center gap-3 bg-white border border-[#E4E4E0] rounded-2xl max-w-lg mx-auto text-center shadow-xs my-8 px-6">
            <span className="text-4xl select-none" aria-hidden="true">
              📦
            </span>
            <h3 className="text-base font-extrabold text-zinc-950 mt-2">
              Aucune création active dans cette catégorie
            </h3>
            <p className="text-xs text-zinc-500 max-w-sm leading-relaxed">
              Il n'y a pas encore d'objet publié pour {category.name}. Découvrez les autres créations
              de l'univers {universe.name}.
            </p>
            <Link
              href={`/${universe.slug}`}
              className="mt-4 px-4 py-2 text-xs font-bold text-white bg-zinc-900 hover:bg-black rounded-lg transition-colors cursor-pointer"
            >
              Explorer l'univers {universe.name}
            </Link>
          </div>
        )}

        {/* 7. PIED DE PAGE CONTEXTUEL */}
        <section className="mt-16 pt-8 border-t border-[#E4E4E0] text-center max-w-xl mx-auto">
          <p className="text-xs font-mono text-zinc-400 uppercase tracking-widest mb-2">
            // FABRICATION ATELIER COMINES
          </p>
          <p className="text-xs text-zinc-500 leading-relaxed">
            Chaque pièce de la catégorie <strong>{category.name}</strong> est conçue et imprimée en 3D
            dans notre atelier à Comines avec des matériaux durables et une finition manuelle soignée.
          </p>
          <div className="mt-4 flex items-center justify-center gap-4 text-xs font-semibold">
            <Link
              href={`/${universe.slug}`}
              className="text-zinc-700 hover:text-[#FF5500] transition-colors inline-flex items-center gap-1"
            >
              <span>← Univers {universe.name}</span>
            </Link>
            <span className="text-zinc-300">•</span>
            <Link
              href="/boutique"
              className="text-zinc-700 hover:text-[#FF5500] transition-colors inline-flex items-center gap-1"
            >
              <span>Toute la boutique →</span>
            </Link>
          </div>
        </section>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
