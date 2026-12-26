"use client";

import { useMemo } from "react";
import { Product } from "@/components/ProductCard";
import { NbProductCard } from "@/components/ui/nb";

export type EditorialTabType = "favoris" | "nouveautes" | "under10";

interface BoutiqueEditorialSelectionProps {
  products: Product[];
  onApplySelectionToCatalogue?: (tab: EditorialTabType) => void;
}

export default function BoutiqueEditorialSelection({
  products,
}: BoutiqueEditorialSelectionProps) {
  const curatedProducts = useMemo(() => {
    const iconicKeywords = ["clicker", "marcel", "boîte", "dragon", "fidget", "support"];
    const found: Product[] = [];

    iconicKeywords.forEach((kw) => {
      const match = products.find(
        (p) =>
          p.name.toLowerCase().includes(kw) &&
          !found.some((f) => f.id === p.id)
      );
      if (match) found.push(match);
    });

    if (found.length < 4) {
      products.forEach((p) => {
        if (found.length < 4 && !found.some((f) => f.id === p.id)) {
          found.push(p);
        }
      });
    }

    return found.slice(0, 4);
  }, [products]);

  if (curatedProducts.length === 0) return null;

  return (
    <section className="mt-14 pt-10 border-t-2 border-[#0D0D0D] font-be-vietnam" aria-labelledby="pepites-heading">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
        <div>
          <span className="text-xs font-black text-[#FF5500] uppercase tracking-[0.08em] block mb-1">
            Sélection éditoriale
          </span>
          <h2 id="pepites-heading" className="text-2xl sm:text-3xl font-black uppercase text-[#0D0D0D] tracking-[-0.025em]">
            Les pépites de l&apos;atelier
          </h2>
        </div>
        <p className="text-xs font-bold text-[#0D0D0D]/80 max-w-sm leading-relaxed">
          Quatre créations singulières qui incarnent l&apos;esprit Spoolio.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        {curatedProducts.map((p, idx) => (
          <NbProductCard
            key={p.id}
            href={`/product/${p.slug}`}
            name={p.name}
            price={p.price}
            regularPrice={p.regular_price}
            onSale={p.on_sale}
            imageSrc={p.images?.[0]?.src || "/images/figma_keychains.jpg"}
            imageAlt={p.name}
            badge="Coup de cœur"
            colorIndex={idx}
          />
        ))}
      </div>
    </section>
  );
}
