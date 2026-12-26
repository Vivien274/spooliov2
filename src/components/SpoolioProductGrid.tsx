"use client";

import { useEffect, useState, useMemo } from "react";
import ProductCard, { Product } from "./ProductCard";
import { NbButton } from "@/components/ui/nb";

interface SpoolioProductGridProps {
  limit?: number;
  filterType?: "latest" | "best-of" | "all";
  showFilters?: boolean;
  compact?: boolean;
  excludeIds?: (number | string)[];
}

export default function SpoolioProductGrid({
  limit,
  filterType = "all",
  showFilters = true,
  compact = false,
  excludeIds = [],
}: SpoolioProductGridProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const categories = useMemo(
    () => [
      "TOUT",
      "Fidgets",
      "Animaux & Figurines",
      "Accessoires",
      "Décoration",
      "Geek / Gaming",
    ],
    []
  );

  const [activeCategory, setActiveCategory] = useState<string>("TOUT");

  useEffect(() => {
    async function fetchProducts() {
      try {
        const res = await fetch("/api/products");
        if (!res.ok) {
          throw new Error("Impossible de récupérer les produits");
        }
        const data: Product[] = await res.json();
        const sorted = [...data].sort((a, b) => {
          const timeA = a.date_created ? new Date(a.date_created).getTime() : 0;
          const timeB = b.date_created ? new Date(b.date_created).getTime() : 0;
          return timeB - timeA;
        });
        setProducts(sorted);
      } catch (err: any) {
        setError(err.message || "Une erreur est survenue lors du chargement des produits");
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, []);

  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (excludeIds && excludeIds.length > 0) {
      result = result.filter(
        (p) =>
          !excludeIds.includes(p.id) &&
          !excludeIds.includes(String(p.id)) &&
          !excludeIds.includes(p.slug)
      );
    }

    if (filterType === "latest") {
      result.sort((a, b) => {
        const timeA = a.date_created ? new Date(a.date_created).getTime() : 0;
        const timeB = b.date_created ? new Date(b.date_created).getTime() : 0;
        return timeB - timeA;
      });
    } else if (filterType === "best-of") {
      const latestIds = [...products]
        .sort((a, b) => {
          const timeA = a.date_created ? new Date(a.date_created).getTime() : 0;
          const timeB = b.date_created ? new Date(b.date_created).getTime() : 0;
          return timeB - timeA;
        })
        .slice(0, 3)
        .map((p) => p.id);

      result = result.filter((p) => !latestIds.includes(p.id));

      const hasRecordedViews = result.some((p) => (p.views || 0) > 0);
      if (hasRecordedViews) {
        result.sort((a, b) => {
          const viewsA = a.views || 0;
          const viewsB = b.views || 0;
          if (viewsB !== viewsA) return viewsB - viewsA;
          return ((b.id * 13) % 11) - ((a.id * 13) % 11);
        });
      } else {
        result.sort((a, b) => ((a.id * 31 + 7) % 19) - ((b.id * 31 + 7) % 19));
      }
    } else if (filterType === "all" && activeCategory !== "TOUT") {
      result = result.filter((product) =>
        product.categories?.some(
          (cat) => cat.name.toLowerCase() === activeCategory.toLowerCase()
        )
      );
    }

    if (limit && limit > 0) {
      return result.slice(0, limit);
    }
    return result;
  }, [products, activeCategory, filterType, limit, excludeIds]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-10 bg-white border-2 border-[#0D0D0D] max-w-md mx-auto text-center font-be-vietnam gap-4">
        <h3 className="text-lg font-black uppercase text-[#0D0D0D]">
          Erreur de chargement
        </h3>
        <p className="text-sm font-medium text-[#0D0D0D]/80">{error}</p>
        <NbButton
          type="button"
          variant="black"
          size="sm"
          onClick={() => {
            setError(null);
            setLoading(true);
            window.location.reload();
          }}
        >
          Réessayer
        </NbButton>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-8 font-be-vietnam">
      {showFilters && filterType === "all" && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {categories.map((tag) => {
            const isActive = activeCategory === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveCategory(tag)}
                className={`px-4 py-2 text-xs font-black uppercase tracking-[0.05em] transition-colors border-2 border-[#0D0D0D] cursor-pointer select-none ${
                  isActive
                    ? "no-invert bg-[#0D0D0D] text-[#FFF8EC]"
                    : "bg-white text-[#0D0D0D] hover:bg-[#FFD23F]"
                }`}
                style={isActive ? { color: "#FFF8EC" } : undefined}
              >
                {tag}
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="flex flex-col justify-between h-full bg-white border-2 border-[#0D0D0D] p-4 animate-pulse"
            >
              <div>
                <div className="w-full aspect-square bg-[#FFF8EC] border-2 border-[#0D0D0D] mb-4" />
                <div className="h-5 w-3/4 bg-[#FFF8EC] mb-2" />
                <div className="h-3 w-1/2 bg-[#FFF8EC] mb-4" />
              </div>
              <div className="pt-3 border-t-2 border-[#0D0D0D] flex items-center justify-between">
                <div className="h-5 w-16 bg-[#FFF8EC]" />
                <div className="h-8 w-20 bg-[#FFF8EC]" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredProducts.length > 0 ? (
        <div className="flex sm:grid overflow-x-auto sm:overflow-visible pb-4 sm:pb-0 gap-4 sm:gap-6 sm:grid-cols-[repeat(auto-fill,minmax(280px,1fr))] snap-x snap-mandatory scrollbar-none px-1">
          {filteredProducts.map((product, index) => (
            <div
              key={product.id}
              className="min-w-[260px] sm:min-w-0 max-w-[285px] sm:max-w-none shrink-0 sm:shrink snap-center flex flex-col"
            >
              <ProductCard product={product} compact={compact} priority={index < 4} />
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 px-6 bg-white border-2 border-[#0D0D0D]">
          <h3 className="text-base font-black uppercase text-[#0D0D0D] mb-1">
            Aucun produit trouvé
          </h3>
          <p className="text-xs font-medium text-[#0D0D0D]/80 max-w-xs mx-auto">
            Aucun objet de la catégorie &laquo;&nbsp;{activeCategory}&nbsp;&raquo; n&apos;a été trouvé pour le moment.
          </p>
        </div>
      )}
    </div>
  );
}
