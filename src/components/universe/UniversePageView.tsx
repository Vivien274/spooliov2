"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import type { UniversePageData } from "@/services/universeService";
import {
  Sparkles,
  ArrowRight,
  SlidersHorizontal,
  Compass,
  Boxes,
  RotateCcw,
} from "lucide-react";

interface UniversePageViewProps {
  data: UniversePageData;
}

const ALL_UNIVERSES = [
  { slug: "art-toys", name: "Art Toys & Collectibles" },
  { slug: "tactile", name: "Tactile & Focus" },
  { slug: "objets-deco", name: "Objets & Déco" },
  { slug: "tabletop", name: "Tabletop" },
];

export default function UniversePageView({ data }: UniversePageViewProps) {
  const { universe, categories, categoryProductMap, products } = data;

  // Selected category filter: null = "Tous"
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<"default" | "price-asc" | "price-desc" | "name-asc">("default");

  // Filter products by selected category
  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (selectedCategoryId !== null) {
      const allowedIds = new Set(categoryProductMap[selectedCategoryId] || []);
      list = list.filter((p) => allowedIds.has(p.id));
    }

    if (sortBy === "price-asc") {
      list.sort((a, b) => parseFloat(a.price || "0") - parseFloat(b.price || "0"));
    } else if (sortBy === "price-desc") {
      list.sort((a, b) => parseFloat(b.price || "0") - parseFloat(a.price || "0"));
    } else if (sortBy === "name-asc") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }

    return list;
  }, [products, selectedCategoryId, categoryProductMap, sortBy]);

  // Find active category item if any
  const activeCategory = categories.find((c) => c.id === selectedCategoryId);

  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col justify-between selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      <Header variant="home-light" />

      {/* Un seul bandeau de couleur en haut de page */}
      <section className="w-full bg-[#7CC6FF] border-b-2 border-[#0D0D0D] pt-24 sm:pt-28 pb-8 sm:pb-10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <nav
              aria-label="Fil d'Ariane"
              className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D]/75 select-none"
            >
              <Link href="/" className="hover:text-[#0D0D0D] transition-colors">
                Accueil
              </Link>
              <span>/</span>
              <Link href="/boutique" className="hover:text-[#0D0D0D] transition-colors">
                Boutique
              </Link>
              <span>/</span>
              <span className="text-[#0D0D0D]">{universe.name}</span>
            </nav>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {ALL_UNIVERSES.map((u) => {
                const isActive = u.slug === universe.slug;
                return (
                  <Link
                    key={u.slug}
                    href={`/${u.slug}`}
                    className={`px-2.5 py-1 text-[11px] font-black uppercase tracking-[0.04em] border-2 border-[#0D0D0D] whitespace-nowrap transition-colors ${
                      isActive
                        ? "no-invert bg-[#0D0D0D] text-[#FFF8EC]"
                        : "bg-white text-[#0D0D0D] hover:bg-[#FFD23F]"
                    }`}
                    style={isActive ? { color: "#FFF8EC" } : undefined}
                  >
                    {u.name}
                  </Link>
                );
              })}
            </div>
          </div>

          <h1 className="font-be-vietnam font-black uppercase text-3xl sm:text-5xl lg:text-6xl leading-[0.95] tracking-[-0.03em] text-[#0D0D0D]">
            {universe.name}
          </h1>
          {(universe.editorialSubtitle || universe.editorialDescription) && (
            <p className="mt-3 text-sm sm:text-base font-bold text-[#0D0D0D] max-w-2xl">
              {universe.editorialSubtitle || universe.editorialDescription}
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-black uppercase tracking-[0.05em] text-[#0D0D0D]">
            <span>{products.length} pièces</span>
            <span>·</span>
            <span>{categories.length} catégories</span>
            <span>·</span>
            <span>Atelier Comines</span>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-12 pt-8 pb-16">

        {/* 3. NAVIGATION DES CATÉGORIES ENFANTS (Chips éditoriales) */}
        {categories.length > 0 && (
          <section className="mb-8" aria-label="Catégories de l'univers">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-mono uppercase tracking-wider text-zinc-500 font-semibold flex items-center gap-1.5">
                <span>Catégories</span>
                <span className="text-zinc-300 font-normal">/</span>
                <span className="text-zinc-700">{universe.name}</span>
              </h2>

              {selectedCategoryId !== null && (
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId(null)}
                  className="text-xs font-mono text-[#FF5500] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Voir tout ({products.length})</span>
                </button>
              )}
            </div>

            {/* Chips bar: Horizontal scroll on mobile, flex wrap on desktop */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 no-scrollbar">
              {/* "Toutes" Chip */}
              <Link
                href={`/${universe.slug}`}
                className="group px-3.5 py-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap border flex items-center gap-2 bg-zinc-900 text-white border-zinc-900 shadow-xs"
              >
                <span>Toutes les créations</span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-zinc-800 text-zinc-300">
                  {products.length}
                </span>
              </Link>

              {/* Child Categories Chips linking to dedicated Category or Collection pages */}
              {categories.map((cat) => {
                const count = (categoryProductMap[cat.id] || []).length;
                const targetUrl =
                  cat.slug === "cabinet-noir"
                    ? "/collections/cabinet-noir"
                    : `/${universe.slug}/${cat.slug}`;

                return (
                  <Link
                    key={cat.id}
                    href={targetUrl}
                    className="group px-3.5 py-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap border flex items-center gap-2 bg-white text-zinc-700 border-[#E4E4E0] hover:border-zinc-300 hover:bg-[#FAF9F6]"
                  >
                    <span>{cat.name}</span>
                    {count > 0 && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-zinc-100 text-zinc-500 group-hover:bg-zinc-200">
                        {count}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* 4. BARRE DE STATUT & TRI */}
        <div className="flex items-center justify-between gap-4 py-3 mb-6 border-b border-[#E4E4E0]/60">
          <div className="text-xs font-mono text-zinc-500">
            {activeCategory ? (
              <span>
                Filtré par : <strong className="text-zinc-900">{activeCategory.name}</strong>{" "}
                ({filteredProducts.length} résultat{filteredProducts.length > 1 ? "s" : ""})
              </span>
            ) : (
              <span>
                Affichage de <strong className="text-zinc-900">{filteredProducts.length}</strong> pièce
                {filteredProducts.length > 1 ? "s" : ""}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="universe-sort-select" className="text-xs font-mono text-zinc-500 hidden sm:inline">
              Tri :
            </label>
            <select
              id="universe-sort-select"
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
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6 mb-12">
            {filteredProducts.map((p, index) => (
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
              Aucune pièce trouvée dans cette catégorie
            </h3>
            <p className="text-xs text-zinc-500 max-w-sm leading-relaxed">
              {selectedCategoryId !== null
                ? "Il n'y a pas encore de pièce active pour cette catégorie précise. Réinitialisez le filtre pour voir toutes les créations de cet univers."
                : "Cet univers ne contient pas encore de pièces publiées dans le catalogue Spoolio."}
            </p>
            {selectedCategoryId !== null && (
              <button
                type="button"
                onClick={() => setSelectedCategoryId(null)}
                className="mt-4 px-4 py-2 text-xs font-bold text-white bg-zinc-900 hover:bg-black rounded-lg transition-colors cursor-pointer"
              >
                Afficher tout l'univers ({products.length})
              </button>
            )}
          </div>
        )}

        {/* 7. FOOTER ÉDITORIAL DE L'UNIVERS */}
        <section className="mt-16 pt-8 border-t border-[#E4E4E0] text-center max-w-xl mx-auto">
          <p className="text-xs font-mono text-zinc-400 uppercase tracking-widest mb-2">
            // FABRICATION LOCALE & SUR MESURE
          </p>
          <p className="text-xs text-zinc-500 leading-relaxed">
            Toutes les créations de l'univers <strong>{universe.name}</strong> sont imprimées en 3D
            avec soin dans notre atelier de Comines, à partir de filaments biosourcés (PLA premium).
          </p>
          <div className="mt-4 flex items-center justify-center gap-4">
            <Link
              href="/boutique"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800 hover:text-[#FF5500] transition-colors"
            >
              <span>Découvrir toute la boutique</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <Footer variant="home-couleurs" />
    </div>
  );
}
