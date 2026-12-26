"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { NbButton } from "@/components/ui/nb";
import type { UniversePageData } from "@/services/universeService";
import { ArrowRight, RotateCcw } from "lucide-react";

interface UniversePageViewProps {
  data: UniversePageData;
}

const ALL_UNIVERSES = [
  { slug: "art-toys", name: "Art Toys & Curiosités" },
  { slug: "tactile", name: "Tactile & Focus" },
  { slug: "objets-deco", name: "Objets & Déco" },
  { slug: "tabletop", name: "Tabletop & Jeux" },
];

export default function UniversePageView({ data }: UniversePageViewProps) {
  const { universe, categories, categoryProductMap, products } = data;

  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<"default" | "price-asc" | "price-desc" | "name-asc">("default");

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

  const activeCategory = categories.find((c) => c.id === selectedCategoryId);

  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col justify-between selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      <Header variant="home-light" />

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
        {categories.length > 0 && (
          <section className="mb-8" aria-label="Catégories de l'univers">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D]">
                Catégories · {universe.name}
              </h2>

              {selectedCategoryId !== null && (
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId(null)}
                  className="text-xs font-black uppercase text-[#FF5500] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Voir tout ({products.length})</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 no-scrollbar">
              <Link
                href={`/${universe.slug}`}
                className="no-invert px-3.5 py-2 text-xs font-black uppercase tracking-[0.04em] whitespace-nowrap border-2 border-[#0D0D0D] flex items-center gap-2 bg-[#0D0D0D] text-[#FFF8EC]"
                style={{ color: "#FFF8EC" }}
              >
                <span>Toutes les créations</span>
                <span className="text-[10px] font-black px-1.5 py-0.5 border border-[#FFF8EC]/40">
                  {products.length}
                </span>
              </Link>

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
                    className="px-3.5 py-2 text-xs font-black uppercase tracking-[0.04em] transition-colors whitespace-nowrap border-2 border-[#0D0D0D] flex items-center gap-2 bg-white text-[#0D0D0D] hover:bg-[#FFD23F]"
                  >
                    <span>{cat.name}</span>
                    {count > 0 && (
                      <span className="text-[10px] font-black px-1.5 py-0.5 border border-[#0D0D0D] bg-[#FFF8EC] text-[#0D0D0D]">
                        {count}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 py-3 mb-6 border-b-2 border-[#0D0D0D]">
          <div className="text-xs font-black uppercase tracking-[0.05em] text-[#0D0D0D]">
            {activeCategory ? (
              <span>
                Filtré par : {activeCategory.name} ({filteredProducts.length} résultat
                {filteredProducts.length > 1 ? "s" : ""})
              </span>
            ) : (
              <span>
                Affichage de {filteredProducts.length} pièce
                {filteredProducts.length > 1 ? "s" : ""}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="universe-sort-select" className="text-xs font-black uppercase tracking-[0.05em] text-[#0D0D0D] hidden sm:inline">
              Tri :
            </label>
            <select
              id="universe-sort-select"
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

        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6 mb-12">
            {filteredProducts.map((p, index) => (
              <div key={p.id} className="h-full">
                <ProductCard product={p} priority={index < 4} />
              </div>
            ))}
          </div>
        ) : (
          <div className="py-16 flex flex-col items-center justify-center gap-4 bg-white border-2 border-[#0D0D0D] max-w-lg mx-auto text-center my-8 px-6">
            <h3 className="text-lg font-black uppercase text-[#0D0D0D]">
              Aucune pièce trouvée dans cette catégorie
            </h3>
            <p className="text-sm text-[#0D0D0D]/80 max-w-sm leading-relaxed font-medium">
              {selectedCategoryId !== null
                ? "Il n'y a pas encore de pièce active pour cette catégorie précise. Réinitialise le filtre pour voir toutes les créations de cet univers."
                : "Cet univers ne contient pas encore de pièces publiées dans le catalogue Spoolio."}
            </p>
            {selectedCategoryId !== null && (
              <NbButton
                type="button"
                variant="black"
                size="md"
                onClick={() => setSelectedCategoryId(null)}
              >
                Afficher tout l&apos;univers ({products.length})
              </NbButton>
            )}
          </div>
        )}

        <section className="mt-16 pt-8 border-t-2 border-[#0D0D0D] text-center max-w-xl mx-auto">
          <p className="text-xs font-black text-[#0D0D0D] uppercase tracking-[0.08em] mb-2">
            Fabrication locale &amp; sur mesure
          </p>
          <p className="text-sm text-[#0D0D0D]/80 font-medium leading-relaxed">
            Toutes les créations de l&apos;univers <strong>{universe.name}</strong> sont imprimées en 3D
            avec soin dans notre atelier de Comines, en PLA biosourcé.
          </p>
          <div className="mt-4 flex items-center justify-center gap-4">
            <Link
              href="/boutique"
              className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-[0.05em] text-[#0D0D0D] hover:text-[#FF5500] transition-colors"
            >
              <span>Découvrir toute la boutique</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
