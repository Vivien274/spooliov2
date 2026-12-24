"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Check, ChevronDown, Loader2, Minus, Plus, X } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Product } from "@/components/ProductCard";
import { Pack } from "@/types/packs";
import { useCart } from "@/context/CartContext";
import { resolveWaterproofOption } from "@/lib/waterproofOption";
import { getSwatchCssColor } from "@/components/ColorSwatchSelector";
import {
  isVideoMedia,
  isYouTubeUrl,
  getYouTubeEmbedUrl,
  getYouTubeThumbnail,
} from "@/lib/mediaUtils";

export interface ProductCouleursClientProps {
  slug: string;
  isDraftPreview?: boolean;
  initialProduct?: Product | null;
  initialRelatedProducts?: Product[];
  initialReviews?: any[];
  breadcrumbItems?: { name: string; url: string }[];
  initialUnavailableColors?: string[];
  initialProductPacks?: Pack[];
}

interface NormalizedAttribute {
  name: string;
  options: string[];
  controlType?: string;
  defaultOption?: string;
}

const RELATED_CARD_COLORS = ["#FF5500", "#FFF8EC", "#FFD23F"] as const;

const POPULAR_COLOR_ORDER = [
  "orange",
  "noir",
  "blanc",
  "bleu",
  "bicolore bleu-vert",
  "bicolore bleu-violet",
  "jaune",
  "rouge",
  "vert",
  "rose poudré",
  "rose pâle",
  "violet",
  "bleu turquoise",
  "argenté",
];

function getPopularColorOptions(options: string[], defaultOption?: string, limit = 5): string[] {
  if (options.length <= limit) return options;
  const picked: string[] = [];
  const used = new Set<string>();

  const tryPick = (targetNorm: string) => {
    if (!targetNorm || picked.length >= limit) return;
    const found = options.find(
      (opt) => !used.has(opt) && normalizeColorKey(opt) === targetNorm
    );
    if (found) {
      picked.push(found);
      used.add(found);
    }
  };

  if (defaultOption) {
    tryPick(normalizeColorKey(defaultOption));
  }
  for (const name of POPULAR_COLOR_ORDER) {
    tryPick(normalizeColorKey(name));
  }
  for (const opt of options) {
    if (picked.length >= limit) break;
    if (!used.has(opt)) {
      picked.push(opt);
      used.add(opt);
    }
  }
  return picked;
}

function decodeHtml(str: string): string {
  if (!str) return "";
  return str
    .replace(/&#039;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ");
}

function normalizeColorKey(val: string): string {
  return val
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\u00a0/g, " ")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isColorAttribute(attr: NormalizedAttribute): boolean {
  const nameLower = String(attr.name || "").toLowerCase();
  return (
    attr.controlType === "color_swatch" ||
    nameLower.includes("couleur") ||
    nameLower.includes("coloris") ||
    nameLower.includes("accent") ||
    nameLower.includes("tube") ||
    nameLower.includes("bague")
  );
}

function extractFirstSentence(html?: string): string {
  if (!html) return "";
  const text = decodeHtml(html.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return "";
  const match = text.match(/^[^.!?]+[.!?]/);
  const sentence = match ? match[0].trim() : text;
  // Espace insécable avant ! ? ; : pour éviter qu'un signe de ponctuation passe seul à la ligne
  return sentence.replace(/\s+([!?;:])/g, "\u00A0$1");
}

function formatPriceFr(raw: string | number): string {
  const num =
    typeof raw === "number"
      ? raw
      : parseFloat(String(raw || "0").replace(",", "."));
  if (!Number.isFinite(num)) return `${raw} €`;
  return `${num.toFixed(2).replace(".", ",")} €`;
}

/**
 * Nettoie une valeur de caractéristique matière pour retirer les formulations interdites
 * ("écoresponsable", "100 % polymère végétal", "matière saine", "recyclable") tout en gardant "PLA biosourcé".
 */
function sanitizeMaterialLabel(raw: string): string {
  const cleaned = raw
    .replace(/100\s*%\s*polym[èe]re\s+v[ée]g[ée]tal/gi, "PLA biosourcé")
    .replace(/[ée]co-?responsables?/gi, "")
    .replace(/mati[èe]re\s+saine/gi, "")
    .replace(/recyclables?/gi, "")
    .replace(/\s*[,·•-]\s*(?=[,·•-]|$)/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned || "PLA biosourcé";
}

/**
 * Calcul exact de la livraison estimée repris à l'identique de ProductDetailClient.tsx
 * (J+3 à J+6 calendaires bruts — non modifié).
 */
function getDeliveryDateRange(): { minStr: string; maxStr: string } {
  const today = new Date();
  const minDelivery = new Date(today);
  minDelivery.setDate(today.getDate() + 3);
  const maxDelivery = new Date(today);
  maxDelivery.setDate(today.getDate() + 6);

  const formatOptions: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "long",
  };
  return {
    minStr: minDelivery.toLocaleDateString("fr-FR", formatOptions),
    maxStr: maxDelivery.toLocaleDateString("fr-FR", formatOptions),
  };
}

export default function ProductCouleursClient({
  initialProduct = null,
  initialRelatedProducts = [],
  initialReviews = [],
  breadcrumbItems = [],
  initialUnavailableColors = [],
}: ProductCouleursClientProps) {
  const { addToCart } = useCart();
  const product = initialProduct;

  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState<boolean>(false);
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [hoveredColors, setHoveredColors] = useState<Record<string, string | null>>({});
  const [expandedColorAttrs, setExpandedColorAttrs] = useState<Record<string, boolean>>({});
  const [isStoryExpanded, setIsStoryExpanded] = useState<boolean>(false);
  const [optionError, setOptionError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [isWaterproofSelected, setIsWaterproofSelected] = useState<boolean>(false);
  const [isAdded, setIsAdded] = useState<boolean>(false);
  const [showStickyBar, setShowStickyBar] = useState<boolean>(false);

  // Formulaire avis (fermé par défaut, ouvert au clic sur "Donner mon avis")
  const [isReviewFormOpen, setIsReviewFormOpen] = useState<boolean>(false);
  const [reviewsList, setReviewsList] = useState<any[]>(initialReviews || []);
  const [reviewName, setReviewName] = useState<string>("");
  const [reviewEmail, setReviewEmail] = useState<string>("");
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>("");
  const [submittingReview, setSubmittingReview] = useState<boolean>(false);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const mainCtaRef = useRef<HTMLDivElement>(null);
  const colorSectionRef = useRef<HTMLDivElement>(null);

  const [unavailableColorNames, setUnavailableColorNames] = useState<string[]>(() =>
    (initialUnavailableColors || []).map((name) => normalizeColorKey(name))
  );

  // Sync live color availability (read-only GET)
  useEffect(() => {
    let active = true;
    fetch("/api/colors", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.colors) return;
        const unavail = data.colors
          .filter((c: { isAvailable?: boolean }) => !c.isAvailable)
          .map((c: { name: string }) => normalizeColorKey(c.name));
        setUnavailableColorNames(unavail);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const isUnavailableColor = (optionName: string): boolean => {
    if (!unavailableColorNames.length) return false;
    const normalizedOpt = normalizeColorKey(optionName);
    if (!normalizedOpt) return false;
    return unavailableColorNames.some((uName) => {
      if (normalizedOpt === uName) return true;
      if (
        normalizedOpt.startsWith(`${uName} (`) ||
        normalizedOpt.startsWith(`${uName} -`)
      ) {
        return true;
      }
      if (uName.includes("/")) {
        return uName
          .split("/")
          .map((part) => part.trim())
          .some((part) => part.length >= 3 && normalizedOpt === part);
      }
      return false;
    });
  };

  // Normalize product attributes & variation prices
  const { attributesList, variationPrices, technicalSpecs } = useMemo(() => {
    if (!product?.attributes) {
      return {
        attributesList: [] as NormalizedAttribute[],
        variationPrices: [] as any[],
        technicalSpecs: (product as any)?.technicalSpecs || null,
      };
    }
    let raw: any = product.attributes;
    if (typeof raw === "string") {
      try {
        raw = JSON.parse(raw);
      } catch {
        raw = {};
      }
    }

    if (Array.isArray(raw)) {
      const list: NormalizedAttribute[] = raw
        .map((a: any) => ({
          name: decodeHtml(a.name || ""),
          options: Array.isArray(a.options)
            ? a.options.map((o: string) => decodeHtml(String(o)).trim()).filter(Boolean)
            : typeof a.values === "string"
              ? a.values
                  .split(",")
                  .map((v: string) => decodeHtml(v).trim())
                  .filter(Boolean)
              : [],
          controlType: a.controlType || "default",
          defaultOption: a.defaultOption || a.photoOption || "",
        }))
        .filter((a: NormalizedAttribute) => a.name && a.options.length > 0);
      return {
        attributesList: list,
        variationPrices: [] as any[],
        technicalSpecs: (product as any)?.technicalSpecs || null,
      };
    }

    const list: NormalizedAttribute[] = Array.isArray(raw?.attributes)
      ? raw.attributes
          .map((a: any) => ({
            name: decodeHtml(a.name || ""),
            options: Array.isArray(a.options)
              ? a.options.map((o: string) => decodeHtml(String(o)).trim()).filter(Boolean)
              : [],
            controlType: a.controlType || "default",
            defaultOption: a.defaultOption || a.photoOption || "",
          }))
          .filter((a: NormalizedAttribute) => a.name && a.options.length > 0)
      : [];

    const vp = Array.isArray(raw?.variationPrices) ? raw.variationPrices : [];
    const specs = (product as any)?.technicalSpecs || raw?.technicalSpecs || null;
    return { attributesList: list, variationPrices: vp, technicalSpecs: specs };
  }, [product]);

  // Initialise les options NON-couleur uniquement ; aucune couleur présélectionnée
  useEffect(() => {
    if (!attributesList.length) {
      setSelectedOptions({});
      return;
    }
    const init: Record<string, string> = {};
    attributesList.forEach((attr) => {
      if (isColorAttribute(attr)) return;
      if (attr.options.length > 0) {
        const defaultOpt = (attr.defaultOption || "").trim();
        const match = defaultOpt
          ? attr.options.find((o) => o.toLowerCase() === defaultOpt.toLowerCase())
          : undefined;
        init[attr.name] = match || attr.options[0];
      }
    });
    setSelectedOptions(init);
    setHoveredColors({});
    setExpandedColorAttrs({});
    setIsStoryExpanded(false);
    setOptionError(null);
    setIsWaterproofSelected(false);
    setActiveImageIndex(0);
  }, [product?.id, attributesList]);

  // Sticky mobile bar when main CTA scrolls out of viewport
  useEffect(() => {
    const handleScroll = () => {
      if (mainCtaRef.current) {
        const rect = mainCtaRef.current.getBoundingClientRect();
        setShowStickyBar(rect.bottom < 0);
      }
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Keyboard navigation in lightbox
  useEffect(() => {
    if (!isLightboxOpen || !product?.images?.length) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsLightboxOpen(false);
      else if (e.key === "ArrowLeft") {
        setActiveImageIndex((prev) =>
          prev === 0 ? product.images.length - 1 : prev - 1
        );
      } else if (e.key === "ArrowRight") {
        setActiveImageIndex((prev) =>
          prev === product.images.length - 1 ? 0 : prev + 1
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isLightboxOpen, product?.images?.length]);

  const waterproofOption = useMemo(
    () => (product ? resolveWaterproofOption(product) : null),
    [product]
  );

  const activeBasePrice = useMemo(() => {
    if (!product) return "0";
    if (variationPrices.length > 0) {
      const matches = variationPrices.filter((vp: any) => {
        if (!vp?.combination || typeof vp.combination !== "object") return false;
        return Object.entries(vp.combination).every(([key, value]) => {
          if (
            !value ||
            String(value).trim() === "" ||
            String(value).toLowerCase().includes("tous")
          ) {
            return true;
          }
          const decodedKey = decodeHtml(key).toLowerCase().trim();
          const selectedEntry = Object.entries(selectedOptions).find(
            ([selKey]) => decodeHtml(selKey).toLowerCase().trim() === decodedKey
          );
          if (!selectedEntry) return false;
          return (
            decodeHtml(String(selectedEntry[1])).toLowerCase().trim() ===
            decodeHtml(String(value)).toLowerCase().trim()
          );
        });
      });

      if (matches.length > 0) {
        matches.sort((a: any, b: any) => {
          const aSpec = Object.values(a.combination).filter(
            (v) => v && String(v).trim() !== ""
          ).length;
          const bSpec = Object.values(b.combination).filter(
            (v) => v && String(v).trim() !== ""
          ).length;
          return bSpec - aSpec;
        });
        if (matches[0]?.price) {
          return String(matches[0].price);
        }
      }
    }
    return String(product.price || "0");
  }, [product, variationPrices, selectedOptions]);

  const basePriceNum =
    parseFloat(String(activeBasePrice).replace(",", ".")) || 0;
  const waterproofExtra =
    waterproofOption && isWaterproofSelected ? waterproofOption.extraPrice : 0;
  const currentPriceNum = basePriceNum + waterproofExtra;
  const currentPriceStr = currentPriceNum.toFixed(2);
  const formattedPrice = formatPriceFr(currentPriceNum);

  const regularPriceNum = product?.regular_price
    ? parseFloat(String(product.regular_price).replace(",", "."))
    : 0;
  const showRegularPrice =
    Boolean(product?.on_sale) &&
    Number.isFinite(regularPriceNum) &&
    regularPriceNum > currentPriceNum;

  const ratingDisplay = useMemo(() => {
    if (reviewsList && reviewsList.length > 0) {
      const avg =
        reviewsList.reduce((acc, r) => acc + (Number(r.rating) || 5), 0) /
        reviewsList.length;
      return `${avg.toFixed(1).replace(".", ",")}/5`;
    }
    return "4,9/5";
  }, [reviewsList]);

  const shortReviews = useMemo(() => {
    return [...(reviewsList || [])]
      .filter((r) => Boolean(r?.comment && String(r.comment).trim().length > 0))
      .sort((a, b) => String(a.comment).trim().length - String(b.comment).trim().length)
      .slice(0, 3);
  }, [reviewsList]);

  const deliveryRange = useMemo(() => getDeliveryDateRange(), []);
  const loyaltyPoints = Math.floor(currentPriceNum / 2);

  if (!product) {
    return (
      <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col">
        <Header variant="home-light" />
        <div className="flex-1 flex items-center justify-center px-6 pt-28 pb-20">
          <div className="text-center space-y-4">
            <h1 className="font-black uppercase text-3xl">Produit introuvable.</h1>
            <Link
              href="/boutique"
              className="no-invert inline-flex items-center gap-2 px-6 py-3.5 bg-[#0D0D0D] text-[#FFF8EC] font-black uppercase text-xs tracking-[0.06em]"
              style={{ color: "#FFF8EC" }}
            >
              Retour à la boutique
            </Link>
          </div>
        </div>
        <Footer variant="home-couleurs" />
      </div>
    );
  }

  const images = product.images && product.images.length > 0 ? product.images : [];
  const activeMedia = images[activeImageIndex] || images[0];
  const isOutOfStock = product.stock === 0;
  const isUnavailable = product.stock === -2;
  const isNotAvailableToBuy = isOutOfStock || isUnavailable;

  const tagline = extractFirstSentence(product.short_description);
  const relatedThree = (initialRelatedProducts || []).slice(0, 3);

  // Caractéristiques non vides uniquement (masquées si vides)
  const specRows: { label: string; value: string }[] = [];
  if (technicalSpecs?.dimensions && String(technicalSpecs.dimensions).trim()) {
    specRows.push({ label: "Dimensions", value: String(technicalSpecs.dimensions).trim() });
  }
  if (technicalSpecs?.weight && String(technicalSpecs.weight).trim()) {
    specRows.push({ label: "Poids", value: String(technicalSpecs.weight).trim() });
  }
  if (technicalSpecs?.material && String(technicalSpecs.material).trim()) {
    specRows.push({
      label: "Matière",
      value: sanitizeMaterialLabel(String(technicalSpecs.material).trim()),
    });
  }
  if (technicalSpecs?.other && String(technicalSpecs.other).trim()) {
    specRows.push({
      label: "Précisions",
      value: sanitizeMaterialLabel(String(technicalSpecs.other).trim()),
    });
  }

  const handleSelectOption = (attrName: string, value: string) => {
    const nextOptions = { ...selectedOptions, [attrName]: value };
    setSelectedOptions(nextOptions);
    setOptionError(null);

    if (variationPrices.length > 0 && images.length > 0) {
      const match = variationPrices.find((vp: any) => {
        if (!vp?.combination || !vp.imageSrc) return false;
        return Object.entries(vp.combination).every(([k, v]) => {
          if (!v || String(v).trim() === "" || String(v).toLowerCase().includes("tous")) {
            return true;
          }
          const sel = nextOptions[decodeHtml(k)] || nextOptions[k];
          return (
            sel &&
            decodeHtml(String(sel)).toLowerCase().trim() ===
              decodeHtml(String(v)).toLowerCase().trim()
          );
        });
      });
      if (match?.imageSrc) {
        const idx = images.findIndex((img) => img.src === match.imageSrc);
        if (idx !== -1) setActiveImageIndex(idx);
      }
    }
  };

  const handleAddToCartClick = () => {
    if (isNotAvailableToBuy) return;

    const missingColorAttr = attributesList.find(
      (attr) => isColorAttribute(attr) && !selectedOptions[attr.name]
    );
    if (missingColorAttr) {
      setOptionError("Choisis ta couleur avant d'ajouter cet objet au panier.");
      colorSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
    }

    const missingOtherAttr = attributesList.find(
      (attr) => !isColorAttribute(attr) && !selectedOptions[attr.name]
    );
    if (missingOtherAttr) {
      setOptionError(
        `Choisis une option pour « ${missingOtherAttr.name} » avant d'ajouter au panier.`
      );
      return;
    }

    setOptionError(null);

    const finalSelectedOptions: Record<string, string> = { ...selectedOptions };
    if (waterproofOption) {
      finalSelectedOptions["Étanchéité"] = isWaterproofSelected
        ? waterproofOption.waterproofLabel
        : waterproofOption.standardLabel;
    }

    const rawAttrs = product.attributes as any;
    const isPack = Boolean(rawAttrs?.isPack || product.productType === "pack");
    const pack = rawAttrs?.pack;

    addToCart(
      {
        productId: product.id,
        name: product.name,
        slug: product.slug,
        price: currentPriceStr,
        selectedOptions: finalSelectedOptions,
        image: images[0]?.src || "/images/hero_background.jpg",
        isAdult: Boolean(product.isAdult),
        isPack,
        packId: pack?.id || (isPack ? product.slug : undefined),
        packComponents:
          isPack && pack?.items
            ? pack.items.map((it: any) => ({
                productId: it.productId,
                name: it.productName || `Produit #${it.productId}`,
                quantity: it.quantity,
                variant: it.variant,
                image: it.productImage,
                slug: it.productSlug,
              }))
            : undefined,
      },
      quantity
    );

    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2000);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError(null);
    setReviewSuccess(null);

    if (!reviewName.trim() || !reviewComment.trim()) {
      setReviewError("Indique ton prénom et ton avis avant d'envoyer.");
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          customerName: reviewName.trim(),
          customerEmail: reviewEmail.trim() || undefined,
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Impossible d'envoyer l'avis.");
      }
      setReviewSuccess("Merci ! Ton avis a bien été enregistré.");
      if (data.review) {
        setReviewsList((prev) => [data.review, ...prev]);
      }
      setReviewName("");
      setReviewEmail("");
      setReviewComment("");
      setReviewRating(5);
    } catch (err: unknown) {
      setReviewError(
        err instanceof Error ? err.message : "Une erreur est survenue."
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col overflow-x-clip selection:bg-[#0D0D0D] selection:text-[#FFF8EC]">
      {/* Header clair de la home */}
      <Header variant="home-light" />

      {/* Spacer pour le header fixe */}
      <div className="h-20 md:h-24 shrink-0 bg-[#FFF8EC]" aria-hidden="true" />

      {/* ===================================================================== */}
      {/* BLOC 1 : ACHAT (FOND CRÈME #FFF8EC)                                   */}
      {/* ===================================================================== */}
      <section
        aria-label="Achat du produit"
        className="w-full bg-[#FFF8EC] border-t-2 border-[#0D0D0D]"
      >
        <div className="w-full grid grid-cols-1 lg:grid-cols-2 items-start">
          {/* MOITIÉ GAUCHE : Photo + miniatures fixes au scroll sur desktop (lg:sticky) */}
          <div className="w-full lg:sticky lg:top-24 lg:self-start lg:border-r-2 lg:border-[#0D0D0D] flex flex-col bg-white">
            {/* Grande photo principale — aucun badge posé dessus, aucun arrondi ni ombre */}
            <div className="relative w-full aspect-square lg:aspect-auto lg:h-[calc(100svh-196px)] lg:min-h-[480px] lg:max-h-[740px] bg-white overflow-hidden border-b-2 border-[#0D0D0D]">
              {activeMedia ? (
                isVideoMedia(activeMedia.src) ? (
                  isYouTubeUrl(activeMedia.src) ? (
                    <iframe
                      src={getYouTubeEmbedUrl(activeMedia.src) || activeMedia.src}
                      title={product.name}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <video
                      src={activeMedia.src}
                      controls
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsLightboxOpen(true)}
                    aria-label={`Agrandir la photo de ${product.name}`}
                    className="relative block w-full h-full cursor-zoom-in focus-visible:outline-4 focus-visible:outline-[#0D0D0D] focus-visible:outline-offset-[-4px]"
                  >
                    <Image
                      src={activeMedia.src}
                      alt={activeMedia.alt || product.name}
                      fill
                      priority
                      quality={90}
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover object-center"
                    />
                  </button>
                )
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#FFF8EC] text-[#0D0D0D] font-black uppercase text-sm">
                  Visuel indisponible
                </div>
              )}

              {/* Flèches noires sur crème */}
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImageIndex((prev) =>
                        prev === 0 ? images.length - 1 : prev - 1
                      )
                    }
                    aria-label="Image précédente"
                    style={{ color: "#0D0D0D" }}
                    className="no-invert absolute left-8 top-1/2 -translate-y-1/2 z-10 w-11 h-11 bg-[#FFF8EC] hover:bg-[#FFD23F] text-[#0D0D0D] border-2 border-[#0D0D0D] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ArrowLeft
                      className="w-5 h-5"
                      style={{ color: "#0D0D0D", stroke: "#0D0D0D" }}
                      aria-hidden="true"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveImageIndex((prev) =>
                        prev === images.length - 1 ? 0 : prev + 1
                      )
                    }
                    aria-label="Image suivante"
                    style={{ color: "#0D0D0D" }}
                    className="no-invert absolute right-4 top-1/2 -translate-y-1/2 z-10 w-11 h-11 bg-[#FFF8EC] hover:bg-[#FFD23F] text-[#0D0D0D] border-2 border-[#0D0D0D] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <ArrowRight
                      className="w-5 h-5"
                      style={{ color: "#0D0D0D", stroke: "#0D0D0D" }}
                      aria-hidden="true"
                    />
                  </button>
                </>
              )}
            </div>

            {/* Miniatures dessous */}
            {images.length > 1 && (
              <div
                aria-label="Miniatures du produit"
                className="w-full bg-[#FFF8EC] px-4 py-3 flex items-center gap-2.5 overflow-x-auto no-scrollbar border-b-2 lg:border-b-0 border-[#0D0D0D]"
              >
                {images.map((img, idx) => {
                  const isActive = idx === activeImageIndex;
                  const thumbSrc = isVideoMedia(img.src)
                    ? isYouTubeUrl(img.src)
                      ? getYouTubeThumbnail(img.src) || "/images/hero_background.jpg"
                      : images[0]?.src || "/images/hero_background.jpg"
                    : img.src;
                  return (
                    <button
                      key={img.id ?? idx}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      aria-label={`Afficher le visuel ${idx + 1}`}
                      aria-current={isActive ? "true" : undefined}
                      className={`relative w-16 h-16 sm:w-18 sm:h-18 shrink-0 bg-white overflow-hidden cursor-pointer border-2 transition-opacity ${
                        isActive
                          ? "border-[#0D0D0D] opacity-100"
                          : "border-[#0D0D0D]/25 opacity-70 hover:opacity-100 hover:border-[#0D0D0D]"
                      }`}
                    >
                      <Image
                        src={thumbSrc}
                        alt={img.alt || `${product.name} — vue ${idx + 1}`}
                        fill
                        sizes="72px"
                        className="object-cover object-center"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* MOITIÉ DROITE : Aérée tout en gardant le bouton Ajouter au panier visible à 1440×900 */}
          <div className="w-full bg-[#FFF8EC] px-5 sm:px-8 lg:px-12 xl:px-16 py-8 sm:py-10 lg:py-10 flex flex-col gap-6 max-w-[720px]">
            {/* Fil d'Ariane + Note */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              {breadcrumbItems.length > 0 && (
                <nav
                  aria-label="Fil d'Ariane"
                  className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#0D0D0D]/75"
                >
                  {breadcrumbItems.slice(0, -1).map((item, idx) => (
                    <span key={item.url} className="inline-flex items-center gap-1.5">
                      {idx > 0 && <span aria-hidden="true">/</span>}
                      <Link
                        href={item.url}
                        className="hover:text-[#FF5500] transition-colors"
                      >
                        {item.name}
                      </Link>
                    </span>
                  ))}
                </nav>
              )}

              <span
                className="font-be-vietnam font-black text-xs sm:text-sm tracking-[0.08em] text-[#0D0D0D] shrink-0"
                aria-label={`Note moyenne ${ratingDisplay}`}
              >
                ★★★★★ {ratingDisplay}
              </span>
            </div>

            {/* Nom + Prix + Accroche d'une phrase */}
            <div className="space-y-3.5 border-b-2 border-[#0D0D0D] pb-6">
              <h1 className="font-be-vietnam font-black uppercase text-[clamp(26px,3.1vw,42px)] leading-[1.06] tracking-[-0.03em] text-[#0D0D0D]">
                {product.name}
              </h1>

              <div className="flex items-baseline gap-3">
                <span className="font-be-vietnam font-black text-2xl sm:text-3xl tabular-nums text-[#0D0D0D]">
                  {formattedPrice}
                </span>
                {showRegularPrice && (
                  <span className="font-be-vietnam font-bold text-base tabular-nums line-through text-[#0D0D0D]/55">
                    {formatPriceFr(regularPriceNum)}
                  </span>
                )}
              </div>

              {tagline && (
                <p className="font-be-vietnam font-semibold text-sm sm:text-base leading-snug text-[#0D0D0D]">
                  {tagline}
                </p>
              )}
            </div>

            {/* Options : carrés de couleur seuls (36px desktop, 44px mobile) + autres attributs + étanchéité */}
            {(attributesList.length > 0 || waterproofOption) && (
              <div ref={colorSectionRef} className="space-y-6">
                {attributesList.map((attr) => {
                  const isColor = isColorAttribute(attr);
                  const availableOptions = isColor
                    ? attr.options.filter((opt) => !isUnavailableColor(opt))
                    : attr.options;
                  const currentVal = selectedOptions[attr.name] || "";
                  const activePreviewColor = hoveredColors[attr.name] || currentVal;

                  if (availableOptions.length === 0) return null;

                  return (
                    <div key={attr.name} className="space-y-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-be-vietnam font-black uppercase text-xs sm:text-sm tracking-[0.05em] text-[#0D0D0D]">
                          {isColor ? (
                            activePreviewColor ? (
                              <>
                                Choisis ta couleur :{" "}
                                <span className="text-[#FF5500]">{activePreviewColor}</span>
                              </>
                            ) : (
                              "Choisis ta couleur"
                            )
                          ) : (
                            `${attr.name} : ${currentVal}`
                          )}
                        </span>
                        {isColor && (
                          <Link
                            href="/palette-couleurs"
                            className="text-[11px] font-bold uppercase tracking-[0.06em] underline underline-offset-2 text-[#0D0D0D] hover:text-[#FF5500] shrink-0"
                          >
                            Nuancier
                          </Link>
                        )}
                      </div>

                      {isColor ? (
                        (() => {
                          const isExpanded = Boolean(expandedColorAttrs[attr.name]);
                          const popularFive = getPopularColorOptions(
                            availableOptions,
                            attr.defaultOption,
                            5
                          );
                          const hasMoreColors = availableOptions.length > 5;
                          const displayedColors =
                            isExpanded || !hasMoreColors
                              ? availableOptions
                              : currentVal && !popularFive.includes(currentVal)
                                ? [...popularFive.slice(0, 4), currentVal]
                                : popularFive;

                          return (
                            <div className="space-y-2.5">
                              <div
                                className="flex flex-wrap items-center gap-2"
                                onMouseLeave={() =>
                                  setHoveredColors((prev) => ({
                                    ...prev,
                                    [attr.name]: null,
                                  }))
                                }
                              >
                                {displayedColors.map((opt) => {
                                  const isSelected = currentVal === opt;
                                  const cssBg = getSwatchCssColor(opt);
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() => handleSelectOption(attr.name, opt)}
                                      onMouseEnter={() =>
                                        setHoveredColors((prev) => ({
                                          ...prev,
                                          [attr.name]: opt,
                                        }))
                                      }
                                      onFocus={() =>
                                        setHoveredColors((prev) => ({
                                          ...prev,
                                          [attr.name]: opt,
                                        }))
                                      }
                                      onBlur={() =>
                                        setHoveredColors((prev) => ({
                                          ...prev,
                                          [attr.name]: null,
                                        }))
                                      }
                                      aria-label={opt}
                                      aria-pressed={isSelected}
                                      title={opt}
                                      className={`relative w-11 h-11 md:w-9 md:h-9 shrink-0 cursor-pointer border-2 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D] ${
                                        isSelected
                                          ? "border-[#0D0D0D] ring-2 ring-offset-2 ring-offset-[#FFF8EC] ring-[#0D0D0D]"
                                          : "border-[#0D0D0D]/40 hover:border-[#0D0D0D]"
                                      }`}
                                      style={{ background: cssBg }}
                                    >
                                      <span className="sr-only">{opt}</span>
                                    </button>
                                  );
                                })}

                                {hasMoreColors && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedColorAttrs((prev) => ({
                                        ...prev,
                                        [attr.name]: !prev[attr.name],
                                      }))
                                    }
                                    aria-expanded={isExpanded}
                                    className="h-11 md:h-9 px-3.5 border-2 border-[#0D0D0D] bg-white hover:bg-[#FFD23F] text-[#0D0D0D] font-be-vietnam font-black uppercase text-[11px] tracking-[0.04em] cursor-pointer transition-colors"
                                  >
                                    {isExpanded
                                      ? "Réduire la palette"
                                      : `Voir toutes les couleurs (${availableOptions.length})`}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })()
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {availableOptions.map((opt) => {
                            const isSelected = currentVal === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => handleSelectOption(attr.name, opt)}
                                aria-pressed={isSelected}
                                className={`px-3.5 py-2 border-2 cursor-pointer transition-colors text-xs sm:text-sm font-black uppercase tracking-[0.04em] ${
                                  isSelected
                                    ? "no-invert bg-[#0D0D0D] text-[#FFF8EC] border-[#0D0D0D]"
                                    : "bg-white text-[#0D0D0D] border-[#0D0D0D] hover:bg-[#FFD23F]"
                                }`}
                                style={isSelected ? { color: "#FFF8EC" } : undefined}
                              >
                                <span style={isSelected ? { color: "#FFF8EC" } : undefined}>
                                  {opt}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Option étanchéité (vases) */}
                {waterproofOption && (
                  <div className="space-y-3">
                    <span className="block font-be-vietnam font-black uppercase text-xs sm:text-sm tracking-[0.05em] text-[#0D0D0D]">
                      Usage fleurs :{" "}
                      {isWaterproofSelected
                        ? waterproofOption.waterproofLabel
                        : waterproofOption.standardLabel}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setIsWaterproofSelected(false)}
                        aria-pressed={!isWaterproofSelected}
                        className={`px-3.5 py-2.5 border-2 text-left cursor-pointer transition-colors ${
                          !isWaterproofSelected
                            ? "no-invert bg-[#0D0D0D] text-[#FFF8EC] border-[#0D0D0D]"
                            : "bg-white text-[#0D0D0D] border-[#0D0D0D] hover:bg-[#FFD23F]"
                        }`}
                        style={!isWaterproofSelected ? { color: "#FFF8EC" } : undefined}
                      >
                        <span
                          className="block font-black uppercase text-xs tracking-[0.04em]"
                          style={!isWaterproofSelected ? { color: "#FFF8EC" } : undefined}
                        >
                          {waterproofOption.standardLabel}
                        </span>
                        <span
                          className="block text-[11px] font-semibold opacity-80"
                          style={!isWaterproofSelected ? { color: "#FFF8EC" } : undefined}
                        >
                          Inclus
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsWaterproofSelected(true)}
                        aria-pressed={isWaterproofSelected}
                        className={`px-3.5 py-2.5 border-2 text-left cursor-pointer transition-colors ${
                          isWaterproofSelected
                            ? "no-invert bg-[#0D0D0D] text-[#FFF8EC] border-[#0D0D0D]"
                            : "bg-white text-[#0D0D0D] border-[#0D0D0D] hover:bg-[#FFD23F]"
                        }`}
                        style={isWaterproofSelected ? { color: "#FFF8EC" } : undefined}
                      >
                        <span
                          className="block font-black uppercase text-xs tracking-[0.04em]"
                          style={isWaterproofSelected ? { color: "#FFF8EC" } : undefined}
                        >
                          {waterproofOption.waterproofLabel}
                        </span>
                        <span
                          className="block text-[11px] font-semibold opacity-80"
                          style={isWaterproofSelected ? { color: "#FFF8EC" } : undefined}
                        >
                          +{formatPriceFr(waterproofOption.extraPrice)}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Message clair si tentative d'ajout sans couleur choisie */}
            {optionError && (
              <div
                role="alert"
                className="px-4 py-2.5 bg-[#FFD23F] border-2 border-[#0D0D0D] text-[#0D0D0D] font-be-vietnam font-black text-xs sm:text-sm uppercase tracking-[0.03em]"
              >
                {optionError}
              </div>
            )}

            {/* Quantité + Bouton Ajouter au panier pleine largeur */}
            <div ref={mainCtaRef} className="space-y-4 pt-1">
              <div className="flex items-center gap-3">
                <span className="font-be-vietnam font-black uppercase text-xs tracking-[0.06em] text-[#0D0D0D]">
                  Quantité
                </span>
                <div className="inline-flex items-center border-2 border-[#0D0D0D] bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Diminuer la quantité"
                    className="w-10 h-10 flex items-center justify-center text-[#0D0D0D] hover:bg-[#FFD23F] cursor-pointer transition-colors"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="w-10 h-10 flex items-center justify-center font-be-vietnam font-black text-sm tabular-nums border-x-2 border-[#0D0D0D]">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label="Augmenter la quantité"
                    className="w-10 h-10 flex items-center justify-center text-[#0D0D0D] hover:bg-[#FFD23F] cursor-pointer transition-colors"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddToCartClick}
                disabled={isNotAvailableToBuy}
                className="no-invert w-full h-13 px-6 bg-[#0D0D0D] hover:bg-[#FF5500] disabled:opacity-45 text-[#FFF8EC] font-be-vietnam font-black uppercase text-sm sm:text-base tracking-[0.06em] flex items-center justify-center gap-2.5 cursor-pointer disabled:cursor-not-allowed transition-colors"
                style={{ color: "#FFF8EC" }}
              >
                {isNotAvailableToBuy ? (
                  <span style={{ color: "#FFF8EC" }}>
                    {isOutOfStock ? "Rupture de stock" : "Indisponible"}
                  </span>
                ) : isAdded ? (
                  <>
                    <Check className="w-5 h-5" aria-hidden="true" />
                    <span style={{ color: "#FFF8EC" }}>Ajouté au panier</span>
                  </>
                ) : (
                  <span style={{ color: "#FFF8EC" }}>
                    Ajouter au panier — {formatPriceFr(currentPriceNum * quantity)}
                  </span>
                )}
              </button>
            </div>

            {/* 3 lignes simples sans cadre : livraison estimée, fait à Comines, points de fidélité */}
            <ul className="pt-2 space-y-2.5 text-sm font-semibold text-[#0D0D0D]">
              <li>
                Livraison estimée : du <strong>{deliveryRange.minStr}</strong> au{" "}
                <strong>{deliveryRange.maxStr}</strong>
              </li>
              <li>Fait à Comines, imprimé et vérifié à l&apos;atelier</li>
              <li>
                {loyaltyPoints > 0
                  ? `+${loyaltyPoints} point${loyaltyPoints > 1 ? "s" : ""} de fidélité sur cette commande`
                  : "Cumule des points de fidélité sur ta commande"}
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* BLOC 2 : PHRASE (BLOC JAUNE #FFD23F, PLEINE LARGEUR)                  */}
      {/* ===================================================================== */}
      {tagline && (
        <section
          aria-label="Accroche produit"
          className="w-full bg-[#FFD23F] text-[#0D0D0D] border-t-2 border-[#0D0D0D] py-16 sm:py-24 lg:py-28"
        >
          <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
            <p className="font-be-vietnam font-black uppercase text-[clamp(34px,6.5vw,92px)] leading-[1.06] tracking-[-0.035em] text-[#0D0D0D] max-w-[1280px]">
              {tagline}
            </p>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* BLOC 3 : DÉTAILS (FOND CRÈME #FFF8EC)                                 */}
      {/* ===================================================================== */}
      <section
        aria-labelledby="product-details-title"
        className="w-full bg-[#FFF8EC] text-[#0D0D0D] border-t-2 border-[#0D0D0D] py-16 sm:py-24"
      >
        <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <h2
              id="product-details-title"
              className="font-be-vietnam font-black uppercase text-[clamp(32px,5vw,64px)] leading-[1.02] tracking-[-0.035em] text-[#0D0D0D]"
            >
              DÉTAILS.
            </h2>

            {/* Avertissement "moins de 36 mois" bien visible, hors des volets */}
            <p
              role="note"
              className="px-4 py-2.5 bg-[#FFD23F] border-2 border-[#0D0D0D] font-be-vietnam font-black uppercase text-xs tracking-[0.04em] text-[#0D0D0D] w-fit"
            >
              Attention : ne convient pas aux enfants de moins de 36 mois (petites pièces).
            </p>
          </div>

          {/* 3 volets dépliables natifs (<details>) : texte long intact et présent dans le HTML */}
          <div className="border-y-2 border-[#0D0D0D] divide-y-2 divide-[#0D0D0D]">
            {/* Volet 1 : Son histoire (description longue intégrale, ouverte par défaut) */}
            <details open className="group">
              <summary className="list-none cursor-pointer py-5 sm:py-6 flex items-center justify-between gap-4 select-none focus-visible:outline-2 focus-visible:outline-[#0D0D0D]">
                <span className="font-be-vietnam font-black uppercase text-xl sm:text-2xl tracking-[-0.02em] text-[#0D0D0D]">
                  Son histoire
                </span>
                <ChevronDown
                  className="w-6 h-6 shrink-0 text-[#0D0D0D] transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="pb-7 max-w-3xl space-y-5">
                {product.description ? (
                  <>
                    <div
                      className={`blog-content-prose text-[#0D0D0D] text-base leading-relaxed [&_h2]:font-be-vietnam [&_h2]:font-black [&_h2]:uppercase [&_h2]:text-xl [&_h2]:mt-6 [&_h2]:mb-2 [&_h3]:font-be-vietnam [&_h3]:font-black [&_h3]:uppercase [&_h3]:text-lg [&_h3]:mt-6 [&_h3]:mb-2 [&_p]:text-[#0D0D0D] [&_li]:text-[#0D0D0D] [&_strong]:text-[#0D0D0D] ${
                        !isStoryExpanded && product.description.length > 480
                          ? "max-h-[240px] overflow-hidden"
                          : ""
                      }`}
                      dangerouslySetInnerHTML={{ __html: product.description }}
                    />
                    {product.description.length > 480 && (
                      <button
                        type="button"
                        onClick={() => setIsStoryExpanded((prev) => !prev)}
                        aria-expanded={isStoryExpanded}
                        className="h-11 px-5 border-2 border-[#0D0D0D] bg-white hover:bg-[#FFD23F] text-[#0D0D0D] font-be-vietnam font-black uppercase text-xs tracking-[0.05em] cursor-pointer transition-colors"
                      >
                        {isStoryExpanded ? "Réduire" : "Lire la suite"}
                      </button>
                    )}
                  </>
                ) : (
                  <p className="text-base leading-relaxed text-[#0D0D0D]">
                    Création imprimée en 3D dans notre atelier de Comines en PLA biosourcé, vérifiée à la main avant expédition.
                  </p>
                )}
              </div>
            </details>

            {/* Volet 2 : Dimensions et matière (masque les caractéristiques vides ; PLA biosourcé uniquement) */}
            <details className="group">
              <summary className="list-none cursor-pointer py-5 sm:py-6 flex items-center justify-between gap-4 select-none focus-visible:outline-2 focus-visible:outline-[#0D0D0D]">
                <span className="font-be-vietnam font-black uppercase text-xl sm:text-2xl tracking-[-0.02em] text-[#0D0D0D]">
                  Dimensions et matière
                </span>
                <ChevronDown
                  className="w-6 h-6 shrink-0 text-[#0D0D0D] transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="pb-7 max-w-3xl space-y-5">
                {specRows.length > 0 && (
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-2 border-[#0D0D0D] bg-white p-5">
                    {specRows.map((row) => (
                      <div key={row.label} className="space-y-1">
                        <dt className="font-be-vietnam font-black uppercase text-xs tracking-[0.06em] text-[#0D0D0D]/70">
                          {row.label}
                        </dt>
                        <dd className="font-be-vietnam font-bold text-sm sm:text-base text-[#0D0D0D]">
                          {row.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
                <p className="text-sm sm:text-base font-medium leading-relaxed text-[#0D0D0D]">
                  Fabriqué en <strong>PLA biosourcé</strong> dans notre atelier de Comines (Nord). Les fines strates de l&apos;impression 3D font partie de la signature de chaque pièce.
                </p>
              </div>
            </details>

            {/* Volet 3 : Livraison et retours */}
            <details className="group">
              <summary className="list-none cursor-pointer py-5 sm:py-6 flex items-center justify-between gap-4 select-none focus-visible:outline-2 focus-visible:outline-[#0D0D0D]">
                <span className="font-be-vietnam font-black uppercase text-xl sm:text-2xl tracking-[-0.02em] text-[#0D0D0D]">
                  Livraison et retours
                </span>
                <ChevronDown
                  className="w-6 h-6 shrink-0 text-[#0D0D0D] transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="pb-7 max-w-3xl space-y-3 text-sm sm:text-base font-medium leading-relaxed text-[#0D0D0D]">
                <p>
                  <strong>Livraison estimée :</strong> du {deliveryRange.minStr} au{" "}
                  {deliveryRange.maxStr}. Expédition suivie en France et en Belgique depuis notre atelier de Comines, ou retrait sur place en Click &amp; Collect.
                </p>
                <p>
                  <strong>Retours :</strong> tu disposes de 14 jours après réception pour retourner un article non personnalisé dans son état d&apos;origine.{" "}
                  <Link
                    href="/retours"
                    className="font-black underline underline-offset-2 hover:text-[#FF5500]"
                  >
                    Voir la politique de retours
                  </Link>
                  .
                </p>
              </div>
            </details>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* BLOC 4 : "ILS VONT BIEN ENSEMBLE" (BLOC BLEU CIEL #7CC6FF)            */}
      {/* ===================================================================== */}
      {relatedThree.length > 0 && (
        <section
          aria-labelledby="product-related-title"
          className="w-full bg-[#7CC6FF] text-[#0D0D0D] border-t-2 border-[#0D0D0D] py-16 sm:py-24"
        >
          <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
            <h2
              id="product-related-title"
              className="font-be-vietnam font-black uppercase text-[clamp(32px,5vw,64px)] leading-[1.02] tracking-[-0.035em] text-[#0D0D0D] mb-10"
            >
              ILS VONT BIEN ENSEMBLE.
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedThree.map((rel, idx) => {
                const cardBg = RELATED_CARD_COLORS[idx % RELATED_CARD_COLORS.length];
                const imgSrc = rel.images?.[0]?.src || "/images/figma_keychains.jpg";
                const relTagline =
                  extractFirstSentence(rel.short_description) ||
                  "Imprimé en petite série dans notre atelier de Comines.";

                return (
                  <Link
                    key={rel.id}
                    href={`/product/${rel.slug}`}
                    className="group flex flex-col border-2 border-[#0D0D0D] overflow-hidden transition-transform duration-150 motion-safe:hover:-translate-y-1"
                    style={{ backgroundColor: cardBg, color: "#0D0D0D" }}
                  >
                    <div className="relative aspect-square w-full bg-white overflow-hidden border-b-2 border-[#0D0D0D]">
                      <Image
                        src={imgSrc}
                        alt={rel.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover object-center transition-transform duration-300 motion-safe:group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between gap-4">
                      <div className="space-y-2">
                        <h3 className="font-be-vietnam font-black uppercase text-xl sm:text-2xl leading-[1.04] tracking-[-0.025em] text-[#0D0D0D]">
                          {rel.name}
                        </h3>
                        <p className="font-be-vietnam font-semibold text-sm leading-snug text-[#0D0D0D] line-clamp-1">
                          {relTagline}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t-2 border-[#0D0D0D]/20">
                        <span className="font-be-vietnam font-black text-xl sm:text-2xl tabular-nums text-[#0D0D0D]">
                          {formatPriceFr(rel.price)}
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
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* BLOC 5 : AVIS (FOND CRÈME #FFF8EC)                                    */}
      {/* ===================================================================== */}
      <section
        aria-labelledby="product-reviews-title"
        className="w-full bg-[#FFF8EC] text-[#0D0D0D] border-t-2 border-[#0D0D0D] py-16 sm:py-24"
      >
        <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <h2
                id="product-reviews-title"
                className="font-be-vietnam font-black uppercase text-[clamp(32px,5vw,64px)] leading-[1.02] tracking-[-0.035em] text-[#0D0D0D]"
              >
                AVIS.
              </h2>
              <p className="font-be-vietnam font-black text-sm sm:text-base tracking-[0.08em] text-[#0D0D0D]">
                ★★★★★ {ratingDisplay}
                {reviewsList.length > 0 && (
                  <span className="font-semibold tracking-normal ml-2">
                    ({reviewsList.length} avis vérifié{reviewsList.length > 1 ? "s" : ""})
                  </span>
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsReviewFormOpen((prev) => !prev)}
              aria-expanded={isReviewFormOpen}
              className="no-invert h-12 px-6 bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] font-be-vietnam font-black uppercase text-xs sm:text-sm tracking-[0.05em] cursor-pointer transition-colors w-fit"
              style={{ color: "#FFF8EC" }}
            >
              <span style={{ color: "#FFF8EC" }}>
                {isReviewFormOpen ? "Fermer le formulaire" : "Donner mon avis"}
              </span>
            </button>
          </div>

          {/* 3 avis courts non modifiés et non tronqués */}
          {shortReviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {shortReviews.map((rev, idx) => (
                <article
                  key={rev.id ?? idx}
                  className="p-6 bg-white border-2 border-[#0D0D0D] flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div
                      className="font-be-vietnam font-black text-base tracking-[0.12em] text-[#0D0D0D]"
                      aria-label={`Note ${rev.rating} sur 5`}
                    >
                      {"★".repeat(Math.max(1, Math.min(5, Number(rev.rating) || 5)))}
                    </div>
                    <p className="font-be-vietnam font-semibold text-sm sm:text-base leading-snug text-[#0D0D0D]">
                      &laquo;&nbsp;{String(rev.comment).trim()}&nbsp;&raquo;
                    </p>
                  </div>
                  <p className="font-be-vietnam font-black uppercase text-xs tracking-[0.08em] text-[#0D0D0D]">
                    — {rev.customerName}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <p className="text-sm sm:text-base font-semibold text-[#0D0D0D]">
              Aucun avis sur cet objet pour le moment. Sois le premier à partager ton retour.
            </p>
          )}

          {/* Formulaire ouvert au clic sur "Donner mon avis" */}
          {isReviewFormOpen && (
            <form
              onSubmit={handleReviewSubmit}
              className="max-w-2xl bg-white border-2 border-[#0D0D0D] p-6 sm:p-8 space-y-5"
            >
              <h3 className="font-be-vietnam font-black uppercase text-xl tracking-[-0.02em] text-[#0D0D0D]">
                Ton avis sur {product.name}
              </h3>

              <div className="space-y-2">
                <span className="block font-be-vietnam font-black uppercase text-xs tracking-[0.06em] text-[#0D0D0D]">
                  Note
                </span>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`${star} étoile${star > 1 ? "s" : ""}`}
                      className={`w-10 h-10 border-2 border-[#0D0D0D] font-black text-lg cursor-pointer transition-colors ${
                        star <= reviewRating
                          ? "bg-[#FFD23F] text-[#0D0D0D]"
                          : "bg-[#FFF8EC] text-[#0D0D0D]/35"
                      }`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="review-name"
                    className="block font-be-vietnam font-black uppercase text-xs tracking-[0.06em] text-[#0D0D0D]"
                  >
                    Prénom *
                  </label>
                  <input
                    id="review-name"
                    type="text"
                    required
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    placeholder="Ex : Camille R."
                    className="w-full h-11 px-3.5 bg-[#FFF8EC] border-2 border-[#0D0D0D] text-sm font-semibold text-[#0D0D0D] focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="review-email"
                    className="block font-be-vietnam font-black uppercase text-xs tracking-[0.06em] text-[#0D0D0D]"
                  >
                    Email (optionnel)
                  </label>
                  <input
                    id="review-email"
                    type="email"
                    value={reviewEmail}
                    onChange={(e) => setReviewEmail(e.target.value)}
                    placeholder="ton@email.fr"
                    className="w-full h-11 px-3.5 bg-[#FFF8EC] border-2 border-[#0D0D0D] text-sm font-semibold text-[#0D0D0D] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="review-comment"
                  className="block font-be-vietnam font-black uppercase text-xs tracking-[0.06em] text-[#0D0D0D]"
                >
                  Ton avis *
                </label>
                <textarea
                  id="review-comment"
                  required
                  rows={4}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Dis-nous ce que tu en penses..."
                  className="w-full p-3.5 bg-[#FFF8EC] border-2 border-[#0D0D0D] text-sm font-semibold text-[#0D0D0D] focus:outline-none"
                />
              </div>

              {reviewError && (
                <p className="px-3.5 py-2 bg-[#FFD23F] border-2 border-[#0D0D0D] text-xs font-black uppercase text-[#0D0D0D]">
                  {reviewError}
                </p>
              )}

              {reviewSuccess && (
                <p className="px-3.5 py-2 bg-[#7CC6FF] border-2 border-[#0D0D0D] text-xs font-black uppercase text-[#0D0D0D]">
                  {reviewSuccess}
                </p>
              )}

              <button
                type="submit"
                disabled={submittingReview}
                className="no-invert h-12 px-7 bg-[#0D0D0D] hover:bg-[#FF5500] disabled:opacity-50 text-[#FFF8EC] font-be-vietnam font-black uppercase text-xs sm:text-sm tracking-[0.05em] inline-flex items-center gap-2 cursor-pointer transition-colors"
                style={{ color: "#FFF8EC" }}
              >
                {submittingReview ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <span style={{ color: "#FFF8EC" }}>Publier mon avis</span>
                )}
              </button>
            </form>
          )}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* BLOC 6 : FOOTER NOIR DE LA HOME                                       */}
      {/* ===================================================================== */}
      <Footer variant="home-couleurs" />

      {/* Barre fixe mobile (prix + bouton noir) quand le bouton principal sort de l'écran */}
      {!isNotAvailableToBuy && (
        <div
          aria-hidden={!showStickyBar}
          className={`fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-[#FFF8EC] border-t-2 border-[#0D0D0D] px-4 py-3 transition-transform duration-200 ${
            showStickyBar ? "translate-y-0" : "translate-y-full pointer-events-none"
          }`}
        >
          <div className="flex items-center justify-between gap-3">
            <span className="font-be-vietnam font-black text-xl tabular-nums text-[#0D0D0D] shrink-0">
              {formatPriceFr(currentPriceNum * quantity)}
            </span>
            <button
              type="button"
              onClick={handleAddToCartClick}
              tabIndex={showStickyBar ? 0 : -1}
              className="no-invert flex-1 h-12 px-5 bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] font-be-vietnam font-black uppercase text-xs tracking-[0.06em] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              style={{ color: "#FFF8EC" }}
            >
              <span style={{ color: "#FFF8EC" }}>
                {isAdded ? "Ajouté au panier" : "Ajouter au panier"}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Lightbox plein écran */}
      {isLightboxOpen && activeMedia && !isVideoMedia(activeMedia.src) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Photo agrandie de ${product.name}`}
          onClick={() => setIsLightboxOpen(false)}
          className="fixed inset-0 z-[100000] bg-[#0D0D0D] flex items-center justify-center p-4 sm:p-8"
        >
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            aria-label="Fermer l'aperçu"
            className="no-invert absolute top-5 right-5 w-11 h-11 bg-[#FFF8EC] text-[#0D0D0D] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" style={{ color: "#0D0D0D" }} aria-hidden="true" />
          </button>
          <div
            className="relative w-full max-w-4xl h-[80svh]"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={activeMedia.src}
              alt={activeMedia.alt || product.name}
              fill
              sizes="100vw"
              className="object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
