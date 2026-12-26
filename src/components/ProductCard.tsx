"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { useTranslation } from "@/context/LanguageContext";
import { Check, Sliders, Plus } from "lucide-react";

export interface Product {
  id: number;
  name: string;
  nameEn?: string | null;
  name_en?: string | null;
  slug: string;
  permalink: string;
  price: string;
  regular_price: string;
  sale_price: string;
  on_sale: boolean;
  productType?: string;
  categories: { id: number; name: string; slug: string }[];
  images: { id: number; src: string; name: string; alt: string }[];
  short_description?: string;
  short_description_en?: string | null;
  shortDescriptionEn?: string | null;
  description?: string;
  description_en?: string | null;
  descriptionEn?: string | null;
  date_created?: string;
  attributes?: any;
  stock?: number;
  tags?: any[];
  views?: number;
  status?: string;
  badge?: string | null;
  isAdult?: boolean;
}

interface ProductCardProps {
  product: Product;
  compact?: boolean;
  priority?: boolean;
  hideBadge?: boolean;
}

function hasProductVariables(p: any): boolean {
  if (p.productType === "variable") return true;
  if (!p.attributes) return false;
  try {
    const parsed =
      typeof p.attributes === "string" ? JSON.parse(p.attributes) : p.attributes;
    if (Array.isArray(parsed) && parsed.length > 0) return true;
    if (
      parsed.attributes &&
      Array.isArray(parsed.attributes) &&
      parsed.attributes.length > 0
    ) {
      return true;
    }
    if (parsed.waterproofOption && parsed.waterproofOption.enabled) return true;
  } catch {}
  return false;
}

function decodeHtml(str: string): string {
  return str
    .replace(/&rsquo;/g, "’")
    .replace(/&lsquo;/g, "‘")
    .replace(/&rdquo;/g, "”")
    .replace(/&ldquo;/g, "“")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function getBadgeLabel(product: Product): {
  label: string;
  orange?: boolean;
} | null {
  if (product.on_sale) {
    return { label: "PROMO", orange: true };
  }

  const customBadge =
    (product.badge &&
      typeof product.badge === "string" &&
      product.badge.trim()) ||
    (product.attributes &&
      typeof product.attributes === "object" &&
      typeof product.attributes.badge === "string" &&
      product.attributes.badge.trim()) ||
    null;

  if (customBadge) {
    return { label: decodeHtml(customBadge) };
  }

  const isHandmade = Boolean(
    product.slug.includes("fait-main") ||
      product.slug.includes("piece-unique") ||
      Boolean((product as any)?.attributes?.uniquePieceData)
  );

  if (isHandmade) {
    return { label: "Pièce unique 1/1", orange: true };
  }

  return null;
}

function formatPriceFr(val: string): string {
  const num = parseFloat(val);
  const formatted = isNaN(num) ? "0,00" : num.toFixed(2).replace(".", ",");
  return `${formatted} €`;
}

export default function ProductCard({
  product,
  compact = false,
  priority = false,
  hideBadge = false,
}: ProductCardProps) {
  const router = useRouter();
  const { addToCart, cartItems } = useCart();
  const { locale } = useTranslation();
  const [justAddedId, setJustAddedId] = useState<number | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);

  const displayName =
    locale === "en" && (product.nameEn || product.name_en)
      ? (product.nameEn || product.name_en)!
      : product.name;

  const validImages = (product.images || []).filter((img) => {
    if (!img?.src) return false;
    return !/youtube\.com\/(shorts|watch)|youtu\.be|\.mp4|\.webm/i.test(
      img.src
    );
  });

  const hasImage = Boolean(validImages[0]?.src);
  const imageUrl = validImages[0]?.src || "/images/figma_keychains.jpg";
  const imageAlt = validImages[0]?.alt || product.name;
  const hasSecondImage = Boolean(validImages[1]?.src);
  const secondImageUrl = validImages[1]?.src || "";
  const secondImageAlt = validImages[1]?.alt || `${product.name} - détail`;

  const badge = hideBadge ? null : getBadgeLabel(product);
  const isVariable = hasProductVariables(product);
  const isAlreadyInCart = cartItems.some(
    (ci) => ci.productId === product.id || ci.slug === product.slug
  );
  const wasJustAdded = justAddedId === product.id;

  const productHref = product.isAdult
    ? `/pas-devant-mamie/${product.slug}`
    : `/product/${product.slug}`;

  const handleButtonClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isVariable) {
      setIsNavigating(true);
      router.push(productHref);
    } else {
      addToCart(
        {
          productId: product.id,
          name: displayName,
          slug: product.slug,
          price: product.price,
          selectedOptions: {},
          isAdult: Boolean(product.isAdult),
          image: imageUrl,
        },
        1,
        true
      );
      setJustAddedId(product.id);
      setTimeout(() => setJustAddedId(null), 1800);
    }
  };

  return (
    <Link
      href={productHref}
      onClick={() => setIsNavigating(true)}
      className={`group relative flex flex-col justify-between h-full rounded-none bg-white border-2 border-[#0D0D0D] overflow-hidden font-be-vietnam transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D] ${
        isNavigating ? "opacity-75" : ""
      }`}
    >
      {/* Photo carrée pleine largeur */}
      <div className="relative w-full aspect-square bg-white border-b-2 border-[#0D0D0D] overflow-hidden shrink-0">
        {hasImage ? (
          <>
            <Image
              src={imageUrl}
              alt={imageAlt}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className={`object-cover object-center transition-transform duration-300 no-invert ${
                hasSecondImage
                  ? "motion-safe:group-hover:opacity-0 motion-safe:group-hover:scale-[1.03]"
                  : "motion-safe:group-hover:scale-[1.03]"
              }`}
              priority={priority}
              unoptimized={
                Boolean(product.isAdult) || imageUrl.startsWith("data:")
              }
            />
            {hasSecondImage && (
              <Image
                src={secondImageUrl}
                alt={secondImageAlt}
                fill
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover object-center absolute inset-0 opacity-0 transition-opacity duration-300 motion-safe:group-hover:opacity-100 no-invert"
                unoptimized={
                  Boolean(product.isAdult) || secondImageUrl.startsWith("data:")
                }
              />
            )}
          </>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-[#FFF8EC] text-[#0D0D0D] text-[10px] font-black uppercase tracking-[0.08em]">
            Spoolio 3D
          </div>
        )}

        {/* Badges utiles uniquement */}
        {badge && (
          <span
            className={`absolute top-2.5 left-2.5 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.06em] border border-[#0D0D0D] z-10 ${
              badge.orange
                ? "bg-[#FF5500] text-[#0D0D0D]"
                : "no-invert bg-[#0D0D0D] text-[#FFF8EC]"
            }`}
            style={badge.orange ? undefined : { color: "#FFF8EC" }}
          >
            {badge.label}
          </span>
        )}

        {product.stock === 0 && (
          <span
            className="no-invert absolute top-2.5 right-2.5 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.06em] bg-[#0D0D0D] text-[#FFF8EC] border border-[#0D0D0D] z-10"
            style={{ color: "#FFF8EC" }}
          >
            Épuisé
          </span>
        )}
      </div>

      {/* Informations & action */}
      <div
        className={`${
          compact ? "p-3" : "p-3.5 sm:p-4"
        } flex flex-col flex-1 justify-between gap-3 bg-white`}
      >
        <h3
          className={`${
            compact ? "text-xs sm:text-sm" : "text-sm sm:text-base"
          } font-black uppercase leading-[1.08] tracking-[-0.02em] text-[#0D0D0D] group-hover:text-[#FF5500] transition-colors line-clamp-2`}
        >
          {displayName}
        </h3>

        <div className="pt-2.5 mt-auto flex items-center justify-between gap-2 border-t-2 border-[#0D0D0D]/15">
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span
              className={`font-black tabular-nums text-sm sm:text-base ${
                product.stock === 0
                  ? "text-[#0D0D0D]/45 line-through"
                  : "text-[#0D0D0D]"
              }`}
            >
              {formatPriceFr(product.price)}
            </span>
            {product.on_sale && product.regular_price && (
              <span className="text-[11px] font-bold tabular-nums text-[#0D0D0D]/55 line-through">
                {formatPriceFr(product.regular_price)}
              </span>
            )}
          </div>

          {product.stock === 0 ? (
            <span className="px-2 py-1 border border-[#0D0D0D] bg-[#FFF8EC] text-[#0D0D0D] text-[10px] font-black uppercase tracking-[0.05em] select-none shrink-0">
              Épuisé
            </span>
          ) : (
            <button
              type="button"
              onClick={handleButtonClick}
              title={
                isVariable
                  ? locale === "en"
                    ? "Choose options"
                    : "Choisir les options"
                  : locale === "en"
                    ? "Add to cart"
                    : "Ajouter au panier"
              }
              aria-label={
                isVariable ? "Choisir les options" : "Ajouter au panier"
              }
              style={
                !isVariable && (isAlreadyInCart || wasJustAdded)
                  ? { backgroundColor: "#FFD23F", color: "#0D0D0D" }
                  : { backgroundColor: "#0D0D0D", color: "#FFF8EC" }
              }
              className="w-10 h-10 shrink-0 border-2 border-[#0D0D0D] flex items-center justify-center cursor-pointer transition-colors hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
            >
              {!isVariable && (isAlreadyInCart || wasJustAdded) ? (
                <Check className="w-4 h-4" aria-hidden="true" />
              ) : isVariable ? (
                <Sliders className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Plus className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      </div>
    </Link>
  );
}
