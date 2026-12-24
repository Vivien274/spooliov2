import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

export const NB_PRODUCT_CARD_COLORS = [
  "#FF5500",
  "#7CC6FF",
  "#FFD23F",
  "#FFF8EC",
] as const;

export interface NbProductCardProps {
  href: string;
  name: string;
  price: string | number;
  regularPrice?: string | number;
  onSale?: boolean;
  imageSrc?: string;
  imageAlt?: string;
  tagline?: string;
  badge?: string | null;
  bgColor?: string;
  colorIndex?: number;
  unoptimizedImage?: boolean;
}

function formatPriceFr(raw: string | number): string {
  const num =
    typeof raw === "number"
      ? raw
      : parseFloat(String(raw || "0").replace(",", "."));
  if (!Number.isFinite(num)) return `${raw} €`;
  return `${num.toFixed(2).replace(".", ",")} €`;
}

export function NbProductCard({
  href,
  name,
  price,
  regularPrice,
  onSale = false,
  imageSrc = "/images/figma_keychains.jpg",
  imageAlt,
  tagline,
  badge,
  bgColor,
  colorIndex = 0,
  unoptimizedImage = false,
}: NbProductCardProps) {
  const resolvedBg =
    bgColor || NB_PRODUCT_CARD_COLORS[colorIndex % NB_PRODUCT_CARD_COLORS.length];

  const priceNum = parseFloat(String(price || "0").replace(",", ".")) || 0;
  const regNum = regularPrice
    ? parseFloat(String(regularPrice).replace(",", "."))
    : 0;
  const showRegular = onSale && Number.isFinite(regNum) && regNum > priceNum;

  return (
    <Link
      href={href}
      className="group flex flex-col rounded-none border-2 border-[#0D0D0D] overflow-hidden font-be-vietnam transition-transform duration-150 motion-safe:hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
      style={{ backgroundColor: resolvedBg, color: "#0D0D0D" }}
    >
      <div className="relative aspect-square w-full bg-white overflow-hidden border-b-2 border-[#0D0D0D]">
        <Image
          src={imageSrc}
          alt={imageAlt || name}
          fill
          unoptimized={unoptimizedImage}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover object-center transition-transform duration-300 motion-safe:group-hover:scale-[1.03]"
        />
        {badge && (
          <span
            className="no-invert absolute top-3 left-3 px-2.5 py-1 bg-[#0D0D0D] text-[#FFF8EC] font-be-vietnam font-black uppercase text-[10px] tracking-[0.08em]"
            style={{ color: "#FFF8EC" }}
          >
            {badge}
          </span>
        )}
      </div>

      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
        <div className="space-y-1.5">
          <h3 className="font-be-vietnam font-black uppercase text-lg sm:text-xl leading-[1.04] tracking-[-0.025em] text-[#0D0D0D]">
            {name}
          </h3>
          {tagline && (
            <p className="font-be-vietnam font-semibold text-sm leading-snug text-[#0D0D0D] line-clamp-1">
              {tagline}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between pt-2 border-t-2 border-[#0D0D0D]/20">
          <div className="flex items-baseline gap-2">
            <span className="font-be-vietnam font-black text-lg sm:text-xl tabular-nums text-[#0D0D0D]">
              {formatPriceFr(price)}
            </span>
            {showRegular && (
              <span className="font-be-vietnam font-bold text-xs tabular-nums line-through text-[#0D0D0D]/60">
                {formatPriceFr(regNum)}
              </span>
            )}
          </div>
          <span className="font-be-vietnam font-black uppercase text-xs tracking-[0.06em] text-[#0D0D0D] inline-flex items-center gap-1">
            <span>Voir</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}
