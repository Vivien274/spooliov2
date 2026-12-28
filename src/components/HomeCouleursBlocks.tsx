"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { Drop, isTeaserDrop } from "@/lib/drops";
import { CATEGORY_PORTALS } from "@/components/HomeCategoryPortals";

/**
 * Nombre de produits affichés dans le bloc "La sélection".
 * Passer à 6 pour afficher 2 rangées de 3 produits.
 */
export const HOME_PRODUCT_COUNT = 3;

const MARQUEE_TEXT = "ART TOYS · TACTILE & FOCUS · OBJETS & DÉCO · TABLETOP · ";

const SELECTION_CARD_COLORS = ["#FF5500", "#7CC6FF", "#FFD23F"] as const;

/**
 * Propositions d'accroches d'une ligne (non écrites en base) utilisées
 * uniquement si un produit de la sélection n'a pas de short_description renseignée.
 * Tu peux ajuster ces propositions librement ici avant de les saisir en base :
 * - Par défaut 1 : "Un objet pop imprimé en petite série à Comines."
 * - Par défaut 2 : "Du caractère sur ton bureau, zéro compromis."
 * - Par défaut 3 : "Pensé pour être touché, montré et gardé."
 */
const PROPOSED_FALLBACK_TAGLINES = [
  "Un objet pop imprimé en petite série à Comines.",
  "Du caractère sur ton bureau, zéro compromis.",
  "Pensé pour être touché, montré et gardé.",
  "Pièce d'atelier en PLA biosourcé, finition soignée.",
  "Un vrai objet-personnage qui attire tous les regards.",
  "Fabriqué dans le Nord, prêt à squatter ton étagère.",
];

const MARCELO_FALLBACK_IMAGE =
  "https://twjqfwigssfkiwjvhpjy.supabase.co/storage/v1/object/public/spoolio-uploads/upload_1793376451386.webp";

/**
 * Images haute définition pour les 4 univers en pleine largeur (50vw × 60vh sur desktop).
 * - Art Toys : /images/kurb-art-toy.jpg (682×1024 — signalée comme petite pour >1440px)
 * - Tactile & Focus : /images/clicker_gallery_2.webp (1600×1067, format paysage adapté à la tuile)
 * - Objets & Déco : vase High Five (si présent dans le catalogue) ou Marcelo
 * - Tabletop & Jeux : /images/imported/Spoolio-tour-a-de-pont-levis-1-scaled.webp (2560×1707)
 */
const UNIVERSE_MEDIA_OVERRIDES: Record<
  string,
  { imageUrl?: string; objectPosition: string }
> = {
  "art-toys": {
    imageUrl: "/images/kurb-art-toy.jpg",
    objectPosition: "50% 30%",
  },
  tactile: {
    imageUrl: "/images/clicker_gallery_2.webp",
    objectPosition: "50% 50%",
  },
  "objets-deco": {
    objectPosition: "50% 45%",
  },
  tabletop: {
    imageUrl: "/images/imported/Spoolio-tour-a-de-pont-levis-1-scaled.webp",
    objectPosition: "50% 50%",
  },
};

function findObjetDecoUniverseImage(products: HomeCouleursProduct[]): string {
  const highFive = products.find((p) => {
    const hay = `${p.name} ${p.slug}`.toLowerCase();
    return hay.includes("high five") || hay.includes("high-five") || hay.includes("highfive");
  });
  if (highFive?.images?.[0]?.src) {
    return highFive.images[0].src;
  }

  const marcelo = products.find((p) => {
    const hay = `${p.name} ${p.slug}`.toLowerCase();
    return hay.includes("marcelo");
  });
  if (marcelo?.images?.[0]?.src) {
    return marcelo.images[0].src;
  }

  return MARCELO_FALLBACK_IMAGE;
}

/**
 * Sélectionne les 3 avis les plus courts parmi les avis disponibles
 * sans jamais les réécrire ni les tronquer.
 */
function pickShortestReviews(reviews: HomeCouleursReview[], count = 3): HomeCouleursReview[] {
  return [...reviews]
    .filter((r) => Boolean(r.comment && r.comment.trim().length > 0))
    .sort((a, b) => a.comment.trim().length - b.comment.trim().length)
    .slice(0, count);
}
const ATELIER_LINES = [
  {
    num: "01",
    lead: "FAIT À COMINES.",
    text: "Conçu, imprimé et vérifié dans notre atelier du Nord.",
  },
  {
    num: "02",
    lead: "EN PETITES SÉRIES.",
    text: "À la commande ou en drops limités, zéro stock qui dort.",
  },
  {
    num: "03",
    lead: "BIEN EMBALLÉ.",
    text: "Envoi suivi en France et en Belgique.",
  },
];

export interface HomeCouleursProduct {
  id: number;
  name: string;
  slug: string;
  price: string;
  short_description?: string;
  badge?: string | null;
  images?: { src: string; alt?: string }[];
  showOnHome?: boolean;
  homeOrder?: number | null;
}

export interface HomeCouleursReview {
  id: number;
  customerName: string;
  rating: number;
  comment: string;
}

interface HomeCouleursBlocksProps {
  featuredDrop?: Drop | null;
  products: HomeCouleursProduct[];
  reviews: HomeCouleursReview[];
  selectionConfig?: {
    desktopCount: number;
    mobileCount: number;
  };
}

function stripHtmlToOneLine(html?: string): string {
  if (!html) return "";
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function isHexDark(hex?: string): boolean {
  if (!hex || !/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex.trim())) {
    return false;
  }
  const clean = hex.trim().slice(1);
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance < 0.42;
}

function DropColorBlock({ drop }: { drop: Drop }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const now = Date.now();
  const startTime = drop.startDate ? new Date(drop.startDate).getTime() : 0;
  const endTime = drop.endDate ? new Date(drop.endDate).getTime() : 0;

  const products = drop.products || [];
  const availableProducts = products.filter(
    (p) => p.status === "publish" && (p.stock ?? 0) > 0
  );
  const hasLoadedProducts = products.length > 0;
  const isSoldOut = hasLoadedProducts && availableProducts.length === 0;
  const isPastStart = startTime > 0 && now >= startTime;
  const isPastEnd = endTime > 0 && now >= endTime;

  let currentStatus: "upcoming" | "live" | "ended" = "upcoming";
  if (isPastEnd || drop.status === "ended" || isSoldOut) {
    currentStatus = "ended";
  } else if (!isTeaserDrop(drop) && (isPastStart || drop.status === "live")) {
    currentStatus = "live";
  } else {
    currentStatus = "upcoming";
  }

  const statusLabel = {
    live: "OUVERT",
    upcoming: "DISPO PROCHAINEMENT",
    ended: "TERMINÉ",
  }[currentStatus];

  const ctaLabel = {
    live: "Découvrir le drop",
    upcoming: "Me prévenir",
    ended: "Voir l'édition",
  }[currentStatus];

  const dropImage =
    drop.bannerImage ||
    products[0]?.images?.[0]?.src ||
    "/images/clicker_gallery_2.webp";

  const dropTitle = drop.dropName || drop.title;

  // Couleur du thème OVERSIZED (aplat franc, zéro dégradé)
  const themeBg = drop.themeColor || drop.theme?.accentColor || "#2457D6";
  const darkBg = isHexDark(themeBg);
  const fgColor = darkBg ? "#FFF8EC" : "#0D0D0D";
  const mutedBorder = darkBg ? "rgba(255, 248, 236, 0.35)" : "rgba(13, 13, 13, 0.25)";

  const handleNotifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Adresse email invalide.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          tag: "drop",
          tags: ["drop", `drop-${drop.slug}`],
          dropSlug: drop.slug,
          dropTitle,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Une erreur est survenue.");
      }
      setSubmitted(true);
      setEmail("");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Impossible d'enregistrer ton inscription."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-labelledby="home-couleurs-drop-title"
      className="no-invert w-full font-be-vietnam"
      style={{ backgroundColor: themeBg, color: fgColor }}
    >
      <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Colonne gauche : infos drop + action actuelle */}
        <div className="lg:col-span-6 flex flex-col justify-between gap-7 order-2 lg:order-1">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className="inline-flex items-center px-3 py-1 font-be-vietnam font-black uppercase text-xs tracking-[0.12em] bg-[#0D0D0D] text-[#FFF8EC]"
                style={{ color: "#FFF8EC" }}
              >
                {drop.dropNumber || "DROP"}
              </span>
              <span
                className="inline-flex items-center gap-2 px-3 py-1 font-mono font-bold uppercase text-[11px] tracking-[0.14em]"
                style={{
                  border: `2px solid ${mutedBorder}`,
                  color: fgColor,
                }}
              >
                <span
                  className="w-2 h-2"
                  style={{
                    backgroundColor:
                      currentStatus === "live"
                        ? "#FFD23F"
                        : currentStatus === "upcoming"
                          ? "#FF5500"
                          : fgColor,
                  }}
                />
                <span>{statusLabel}</span>
              </span>
            </div>

            <h2
              id="home-couleurs-drop-title"
              className="font-be-vietnam font-black uppercase text-[clamp(44px,7vw,92px)] leading-[0.9] tracking-[-0.04em]"
              style={{ color: fgColor }}
            >
              {dropTitle}
            </h2>

            {(drop.tagline || drop.description) && (
              <p
                className="font-be-vietnam font-semibold text-base sm:text-lg lg:text-xl leading-[1.35] max-w-xl"
                style={{ color: fgColor }}
              >
                {drop.tagline || drop.description}
              </p>
            )}
          </div>

          {currentStatus === "upcoming" ? (
            <div className="space-y-3">
              <p
                className="font-be-vietnam font-bold text-sm sm:text-base"
                style={{ color: fgColor }}
              >
                Dispo prochainement, inscris-toi pour être prévenu.
              </p>

              {submitted ? (
                <div
                  className="inline-flex items-center gap-2 px-4 py-3 bg-[#0D0D0D] text-[#FFF8EC] text-sm font-bold"
                  style={{ color: "#FFF8EC" }}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>C&apos;est noté ! Tu seras prévenu dès l&apos;ouverture.</span>
                </div>
              ) : (
                <form onSubmit={handleNotifySubmit} noValidate className="flex flex-col gap-2 max-w-md">
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="ton@email.fr"
                      aria-label="Adresse e-mail pour être prévenu de la sortie du drop"
                      aria-invalid={error ? true : undefined}
                      className="nb-field w-full sm:flex-1 h-12 min-h-[48px] px-4 bg-white text-[#0D0D0D] placeholder:text-[#0D0D0D]/55 border-2 border-[#0D0D0D] text-base font-semibold"
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="no-invert w-full sm:w-auto h-12 min-h-[48px] px-6 bg-[#0D0D0D] hover:bg-[#0D0D0D]/85 disabled:opacity-50 text-[#FFF8EC] border-2 border-[#0D0D0D] font-be-vietnam font-black uppercase text-xs sm:text-sm tracking-[0.04em] inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors"
                      style={{ color: "#FFF8EC" }}
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <>
                          <span style={{ color: "#FFF8EC" }}>Me prévenir</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </>
                      )}
                    </button>
                  </div>
                  {error && (
                    <p
                      role="alert"
                      className="text-xs font-black px-2.5 py-1.5 bg-[#FFD23F] border-2 border-[#0D0D0D] text-[#0D0D0D] w-fit"
                    >
                      {error}
                    </p>
                  )}
                </form>
              )}
            </div>
          ) : (
            <div>
              <Link
                href={`/drops/${drop.slug}`}
                className="no-invert inline-flex items-center gap-2.5 px-7 py-4 bg-[#0D0D0D] hover:bg-[#0D0D0D]/85 text-[#FFF8EC] font-be-vietnam font-black uppercase text-xs sm:text-sm tracking-[0.04em] transition-colors"
                style={{ color: "#FFF8EC" }}
              >
                <span style={{ color: "#FFF8EC" }}>{ctaLabel}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>

        {/* Colonne droite : grande photo du drop, applat net */}
        <div className="lg:col-span-6 order-1 lg:order-2">
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0D0D0D] border-2 border-[#0D0D0D]">
            <Image
              src={dropImage}
              alt={dropTitle}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-center"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export default function HomeCouleursBlocks({
  featuredDrop,
  products,
  reviews,
  selectionConfig,
}: HomeCouleursBlocksProps) {
  const desktopCount = Math.max(1, selectionConfig?.desktopCount ?? HOME_PRODUCT_COUNT);
  const mobileCount = Math.max(1, selectionConfig?.mobileCount ?? HOME_PRODUCT_COUNT);
  const maxVisibleCount = Math.max(desktopCount, mobileCount);

  const selectedProducts = products
    .filter((p) => Boolean(p.showOnHome))
    .sort((a, b) => {
      const orderA = typeof a.homeOrder === "number" ? a.homeOrder : Number.MAX_SAFE_INTEGER;
      const orderB = typeof b.homeOrder === "number" ? b.homeOrder : Number.MAX_SAFE_INTEGER;
      if (orderA !== orderB) return orderA - orderB;
      return a.id - b.id;
    })
    .slice(0, maxVisibleCount);

  const objetDecoImage = findObjetDecoUniverseImage(products);
  const universes = CATEGORY_PORTALS.slice(0, 4).map((portal) => {
    const override = UNIVERSE_MEDIA_OVERRIDES[portal.id];
    const imageUrl =
      portal.id === "objets-deco"
        ? objetDecoImage
        : override?.imageUrl || portal.imageUrl;
    return {
      ...portal,
      imageUrl,
      objectPosition: override?.objectPosition || "50% 50%",
    };
  });
  const shortReviews = pickShortestReviews(reviews, 3);

  return (
    <div className="w-full flex flex-col font-be-vietnam">
      {/* BLOC 1 — NOIR, FIN : Bandeau défilant des univers */}
      <div
        aria-label="Univers Spoolio"
        className="no-invert w-full bg-[#0D0D0D] text-[#FFF8EC] py-3.5 sm:py-4 overflow-hidden select-none"
      >
        <div className="inline-flex w-max items-center motion-safe:animate-[marquee_28s_linear_infinite] motion-reduce:animate-none">
          <div
            className="inline-flex items-center shrink-0 whitespace-nowrap font-be-vietnam font-black uppercase text-lg sm:text-2xl lg:text-[28px] leading-none tracking-[-0.02em]"
            style={{ color: "#FFF8EC" }}
          >
            <span className="pr-4" style={{ color: "#FFF8EC" }}>{MARQUEE_TEXT}</span>
            <span className="pr-4" style={{ color: "#FFF8EC" }}>{MARQUEE_TEXT}</span>
            <span className="pr-4" style={{ color: "#FFF8EC" }}>{MARQUEE_TEXT}</span>
          </div>
          <div
            aria-hidden="true"
            className="inline-flex items-center shrink-0 whitespace-nowrap font-be-vietnam font-black uppercase text-lg sm:text-2xl lg:text-[28px] leading-none tracking-[-0.02em] motion-reduce:hidden"
            style={{ color: "#FFF8EC" }}
          >
            <span className="pr-4" style={{ color: "#FFF8EC" }}>{MARQUEE_TEXT}</span>
            <span className="pr-4" style={{ color: "#FFF8EC" }}>{MARQUEE_TEXT}</span>
            <span className="pr-4" style={{ color: "#FFF8EC" }}>{MARQUEE_TEXT}</span>
          </div>
        </div>
      </div>

      {/* BLOC 2 — COULEUR DU THÈME OVERSIZED : Le drop */}
      {featuredDrop && <DropColorBlock drop={featuredDrop} />}

      {/* BLOC 3 — CRÈME : La sélection (constante HOME_PRODUCT_COUNT = 3, cases de couleur unie) */}
      {selectedProducts.length > 0 && (
        <section
          id="home-selection"
          aria-labelledby="home-couleurs-selection-title"
          className="w-full bg-[#FFF8EC] text-[#0D0D0D] scroll-mt-20 py-16 sm:py-24"
        >
          <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
            <div className="mb-10 sm:mb-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <h2
                id="home-couleurs-selection-title"
                className="font-be-vietnam font-black uppercase text-[clamp(36px,6vw,76px)] leading-[0.9] tracking-[-0.04em] text-[#0D0D0D]"
              >
                LA SÉLECTION.
              </h2>
              <span className="font-be-vietnam font-bold uppercase text-xs sm:text-sm tracking-[0.08em] text-[#0D0D0D]">
                CHOISIS À L&apos;ATELIER
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {selectedProducts.map((product, idx) => {
                const cardBg =
                  SELECTION_CARD_COLORS[idx % SELECTION_CARD_COLORS.length];
                const imgSrc =
                  product.images?.[0]?.src || "/images/figma_keychains.jpg";
                const rawTagline = stripHtmlToOneLine(product.short_description);
                const tagline =
                  rawTagline ||
                  PROPOSED_FALLBACK_TAGLINES[idx % PROPOSED_FALLBACK_TAGLINES.length];
                const numericPrice = parseFloat(product.price || "0");
                const formattedPrice = isNaN(numericPrice)
                  ? `${product.price} €`
                  : `${numericPrice.toFixed(2).replace(".", ",")} €`;

                const visibleMobile = idx < mobileCount;
                const visibleDesktop = idx < desktopCount;
                const visibilityCls =
                  visibleMobile && visibleDesktop
                    ? "flex"
                    : visibleDesktop
                    ? "hidden md:flex"
                    : "flex md:hidden";

                return (
                  <Link
                    key={product.id}
                    href={`/product/${product.slug}`}
                    className={`group ${visibilityCls} flex-col border-2 border-[#0D0D0D] overflow-hidden transition-transform duration-150 motion-safe:hover:-translate-y-1`}
                    style={{ backgroundColor: cardBg, color: "#0D0D0D" }}
                  >
                    <div className="relative aspect-square w-full bg-white overflow-hidden border-b-2 border-[#0D0D0D]">
                      <Image
                        src={imgSrc}
                        alt={product.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover object-center transition-transform duration-300 motion-safe:group-hover:scale-[1.03]"
                      />
                    </div>

                    <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between gap-4">
                      <div className="space-y-2">
                        <h3 className="font-be-vietnam font-black uppercase text-xl sm:text-2xl leading-[1.02] tracking-[-0.03em] text-[#0D0D0D]">
                          {product.name}
                        </h3>
                        <p className="font-be-vietnam font-semibold text-sm leading-snug text-[#0D0D0D] line-clamp-1">
                          {tagline}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t-2 border-[#0D0D0D]/20">
                        <span className="font-be-vietnam font-black text-xl sm:text-2xl tabular-nums text-[#0D0D0D]">
                          {formattedPrice}
                        </span>
                        <span className="font-be-vietnam font-black uppercase text-xs tracking-[0.06em] text-[#0D0D0D] inline-flex items-center gap-1">
                          <span>Voir</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>

            <div className="mt-10 sm:mt-14 flex justify-center">
              <Link
                href="/boutique"
                className="no-invert inline-flex items-center gap-2.5 px-8 py-4 bg-[#0D0D0D] hover:bg-[#0D0D0D]/85 text-[#FFF8EC] font-be-vietnam font-black uppercase text-xs sm:text-sm tracking-[0.05em] transition-colors"
                style={{ color: "#FFF8EC" }}
              >
                <span style={{ color: "#FFF8EC" }}>Voir toute la boutique</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* BLOC 4 — JAUNE : Bandeau titre + 4 univers en pleine largeur (100vw, collés, 2 par ligne sur desktop, 1 sur mobile) */}
      <section
        aria-labelledby="home-couleurs-universes-title"
        className="w-full bg-[#FFD23F] text-[#0D0D0D]"
      >
        {/* Bandeau jaune aligné sur le reste de la page */}
        <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-10 sm:py-12">
          <h2
            id="home-couleurs-universes-title"
            className="font-be-vietnam font-black uppercase text-[clamp(36px,6vw,76px)] leading-[0.9] tracking-[-0.04em] text-[#0D0D0D]"
          >
            LES 4 UNIVERS.
          </h2>
        </div>

        {/* 4 tuiles sur 100% de la largeur, collées, sans marge ni bordure ni arrondi */}
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-0">
          {universes.map((portal) => (
            <Link
              key={portal.id}
              href={portal.href}
              className="group relative block w-full h-[45svh] md:h-[60vh] overflow-hidden bg-[#0D0D0D] rounded-none border-0 m-0 p-0 focus-visible:outline-4 focus-visible:outline-[#0D0D0D] focus-visible:outline-offset-[-4px] focus-visible:z-10"
            >
              <Image
                src={portal.imageUrl}
                alt={portal.title}
                fill
                quality={90}
                sizes="(max-width: 768px) 100vw, 50vw"
                style={{ objectPosition: portal.objectPosition }}
                className="object-cover transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.03] motion-reduce:transform-none"
              />

              {/* Étiquette jaune unie en bas à gauche : nom de l'univers + flèche, sans description */}
              <span className="absolute bottom-0 left-0 z-10 inline-flex items-center gap-3 px-5 py-3.5 sm:px-6 sm:py-4 bg-[#FFD23F] text-[#0D0D0D] font-be-vietnam font-black uppercase text-base sm:text-xl lg:text-2xl leading-none tracking-[-0.025em]">
                <span>{portal.title}</span>
                <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* BLOC 5 — CRÈME : L'atelier en 3 lignes courtes, puis 3 avis courts */}
      <section
        aria-labelledby="home-couleurs-atelier-title"
        className="w-full bg-[#FFF8EC] text-[#0D0D0D] py-16 sm:py-24"
      >
        <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 space-y-14 sm:space-y-20">
          {/* Partie 1 : L'atelier en 3 lignes courtes */}
          <div>
            <h2
              id="home-couleurs-atelier-title"
              className="font-be-vietnam font-black uppercase text-[clamp(36px,6vw,76px)] leading-[0.9] tracking-[-0.04em] text-[#0D0D0D] mb-8 sm:mb-10"
            >
              L&apos;ATELIER.
            </h2>

            <ul className="border-y-2 border-[#0D0D0D] divide-y-2 divide-[#0D0D0D]">
              {ATELIER_LINES.map((item) => (
                <li
                  key={item.num}
                  className="py-5 sm:py-6 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-6"
                >
                  <span className="font-be-vietnam font-black text-sm sm:text-base tracking-[0.08em] text-[#0D0D0D] shrink-0">
                    {item.num}
                  </span>
                  <p className="font-be-vietnam text-base sm:text-xl lg:text-2xl leading-snug text-[#0D0D0D]">
                    <strong className="font-black uppercase tracking-[-0.02em]">
                      {item.lead}
                    </strong>{" "}
                    <span className="font-medium">{item.text}</span>
                  </p>
                </li>
              ))}
            </ul>
          </div>

          {/* Partie 2 : 3 avis courts (vrais avis complets, ni réécrits ni tronqués, note moyenne 4,9/5) */}
          {shortReviews.length > 0 && (
            <div className="space-y-6">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-be-vietnam font-black uppercase text-xl sm:text-2xl tracking-[-0.03em] text-[#0D0D0D]">
                  ILS LES ONT ADOPTÉS
                </h3>
                <span className="font-be-vietnam font-black text-sm tracking-[0.12em] text-[#0D0D0D]">
                  ★★★★★ 4,9/5 sur Google
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {shortReviews.map((review) => (
                  <article
                    key={review.id}
                    className="p-6 bg-white border-2 border-[#0D0D0D] flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div
                        className="font-be-vietnam font-black text-base tracking-[0.12em] text-[#0D0D0D]"
                        aria-label={`Note ${review.rating} sur 5`}
                      >
                        {"★".repeat(Math.max(1, Math.min(5, review.rating)))}
                      </div>
                      <p className="font-be-vietnam font-semibold text-sm sm:text-base leading-snug text-[#0D0D0D]">
                        &laquo;&nbsp;{review.comment.trim()}&nbsp;&raquo;
                      </p>
                    </div>
                    <p className="font-be-vietnam font-black uppercase text-xs tracking-[0.08em] text-[#0D0D0D]">
                      — {review.customerName}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* BLOC 6 — ORANGE : La phrase manifeste en énorme + bouton Voir la boutique */}
      <section
        aria-label="Manifeste Spoolio"
        className="w-full bg-[#FF5500] text-[#0D0D0D] py-20 sm:py-28 lg:py-36"
      >
        <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 flex flex-col items-center text-center gap-8 sm:gap-10">
          <h2 className="font-be-vietnam font-black uppercase text-[clamp(40px,8.5vw,122px)] leading-[1.06] tracking-[-0.04em] text-[#0D0D0D] max-w-[1200px]">
            NOS OBJETS ONT UNE TRONCHE. MÊME LES VASES.
          </h2>

          <Link
            href="/boutique"
            className="no-invert inline-flex items-center gap-3 px-8 py-4 sm:px-10 sm:py-5 bg-[#0D0D0D] hover:bg-[#0D0D0D]/85 text-[#FFF8EC] font-be-vietnam font-black uppercase text-sm sm:text-base tracking-[0.05em] transition-colors"
            style={{ color: "#FFF8EC" }}
          >
            <span style={{ color: "#FFF8EC" }}>Voir la boutique</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
