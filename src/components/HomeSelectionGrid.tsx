import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

export interface HomeSelectionProduct {
  id: number;
  name: string;
  slug: string;
  price: string;
  regular_price?: string;
  sale_price?: string;
  on_sale?: boolean;
  badge?: string | null;
  images?: { src: string; alt?: string }[];
  showOnHome?: boolean;
  homeOrder?: number | null;
}

interface HomeSelectionGridProps {
  products: HomeSelectionProduct[];
}

function isNewBadge(badge?: string | null): boolean {
  if (!badge) return false;
  const norm = badge.trim().toLowerCase();
  return norm.includes("nouveau") || norm === "new";
}

export default function HomeSelectionGrid({ products }: HomeSelectionGridProps) {
  const selected = products
    .filter((p) => Boolean(p.showOnHome))
    .sort((a, b) => {
      const orderA = typeof a.homeOrder === "number" ? a.homeOrder : Number.MAX_SAFE_INTEGER;
      const orderB = typeof b.homeOrder === "number" ? b.homeOrder : Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) return orderA - orderB;
      return a.id - b.id;
    })
    .slice(0, 8);

  // Si aucun produit n'est coché, la section ne s'affiche pas (aucun repli).
  if (selected.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="home-selection-title"
      className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 font-be-vietnam"
    >
      <div className="mb-8 sm:mb-10 flex items-end justify-between gap-4">
        <h2
          id="home-selection-title"
          className="text-3xl sm:text-4xl lg:text-[42px] font-black tracking-[-0.03em] text-[#0D0D0D] leading-none"
        >
          La sélection
        </h2>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {selected.map((product) => {
          const imgSrc = product.images?.[0]?.src || "/images/figma_keychains.jpg";
          const showNew = isNewBadge(product.badge);
          const numericPrice = parseFloat(product.price || "0");
          const formattedPrice = isNaN(numericPrice)
            ? `${product.price}€`
            : `${numericPrice.toFixed(2).replace(".", ",")} €`;

          return (
            <Link
              key={product.id}
              href={`/product/${product.slug}`}
              className="group flex flex-col bg-white border border-[#E4E4E0] rounded-xl overflow-hidden transition-all duration-200 hover:border-[#0D0D0D] motion-safe:hover:-translate-y-0.5 hover:shadow-[4px_4px_0px_#0D0D0D]"
            >
              <div className="relative aspect-square w-full bg-[#FAF9F6] overflow-hidden border-b border-[#E4E4E0]">
                <Image
                  src={imgSrc}
                  alt={product.images?.[0]?.alt || product.name}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover object-center group-hover:scale-[1.03] transition-transform duration-300 ease-out"
                />
                {showNew && (
                  <span className="no-invert absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#0D0D0D] text-white font-mono text-[10px] font-bold uppercase tracking-wider">
                    NOUVEAU
                  </span>
                )}
              </div>

              <div className="p-3.5 sm:p-4 flex flex-col flex-1 justify-between gap-2">
                <h3 className="font-be-vietnam font-semibold text-sm sm:text-[15px] text-[#0D0D0D] leading-snug line-clamp-2 group-hover:text-[#FF5500] transition-colors">
                  {product.name}
                </h3>
                <span className="font-be-vietnam font-bold text-sm sm:text-base text-[#0D0D0D] tabular-nums">
                  {formattedPrice}
                </span>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="mt-10 sm:mt-12 flex justify-center">
        <Link
          href="/boutique"
          className="no-invert inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl bg-[#0D0D0D] hover:bg-[#FF5500] text-white font-be-vietnam font-bold text-sm tracking-tight transition-colors duration-200"
        >
          <span>Voir toute la boutique</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
