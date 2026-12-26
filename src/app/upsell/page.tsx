"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { useCart } from "@/context/CartContext";
import Footer from "@/components/Footer";
import { NbAlert } from "@/components/ui/nb";
import { MANUFACTURING_LEAD_TIME_LABEL } from "@/lib/deliveryEstimate";
import { DEFAULT_SHIPPING_CONFIG, ShippingConfig } from "@/types/shipping";

interface Product {
  id: number;
  name: string;
  slug: string;
  price: string;
  regular_price: string;
  sale_price: string;
  on_sale: boolean;
  images: { id: number; src: string; name: string; alt: string }[];
  short_description?: string;
  categories?: { id: number; name: string; slug: string }[];
}

export default function UpsellPage() {
  const router = useRouter();
  const {
    cartItems,
    cartTotal,
    addToCart,
    syncItemPrices,
    appliedPromo,
    appliedGiftCard,
    discountAmount,
    shippingCost,
    cartTotalWithShipping,
  } = useCart();
  const [catalog, setCatalog] = useState<Product[]>([]);
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [addingIds, setAddingIds] = useState<Record<number, boolean>>({});
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [adultAgeCertified, setAdultAgeCertified] = useState<boolean>(false);
  const [shippingConfig, setShippingConfig] = useState<ShippingConfig>(
    DEFAULT_SHIPPING_CONFIG
  );

  const hasAdultItems = cartItems.some((item) => Boolean(item.isAdult));

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const res = await fetch("/api/shipping-config");
        if (res.ok) {
          const data = await res.json();
          if (data.config) {
            setShippingConfig(data.config);
          }
        }
      } catch (e) {
        console.error("Failed to load shipping config in upsell:", e);
      }
    };
    fetchConfig();

    const fetchProducts = async () => {
      try {
        const res = await fetch("/api/products");
        if (res.ok) {
          const data = await res.json();
          const items = Array.isArray(data) ? data : data.products || [];
          setCatalog(items);
        }
      } catch (e) {
        console.error("Failed to load catalog products:", e);
      } finally {
        setLoadingSuggestions(false);
      }
    };
    fetchProducts();
  }, []);

  useEffect(() => {
    if (catalog.length === 0) return;

    const inCartIds = new Set(cartItems.map((item) => String(item.productId)));
    const missingAmount = shippingConfig.freeShippingThreshold - cartTotal;
    const available = catalog.filter((p) => !inCartIds.has(String(p.id)));

    let filtered: Product[] = [];
    if (missingAmount > 0) {
      const prioritize = available.filter(
        (p) => parseFloat(p.price) >= missingAmount
      );
      prioritize.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
      filtered = prioritize.slice(0, 3);

      if (filtered.length < 3) {
        const remaining = available
          .filter((p) => !filtered.some((f) => f.id === p.id))
          .sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
        filtered = [...filtered, ...remaining].slice(0, 3);
      }
    } else {
      filtered = available
        .sort((a, b) => parseFloat(a.price) - parseFloat(b.price))
        .slice(0, 3);
    }

    setSuggestions(filtered);
  }, [catalog, cartItems, cartTotal, shippingConfig.freeShippingThreshold]);

  useEffect(() => {
    if (cartItems.length === 0 && !checkoutLoading) {
      router.push("/");
    }
  }, [cartItems, checkoutLoading, router]);

  const handleAddSuggestion = (p: Product) => {
    setAddingIds((prev) => ({ ...prev, [p.id]: true }));
    addToCart(
      {
        productId: p.id,
        name: p.name,
        slug: p.slug,
        price: p.sale_price || p.price,
        selectedOptions: {},
        image: p.images[0]?.src || "/images/figma_keychains.jpg",
      },
      1,
      false
    );
    setTimeout(() => {
      setAddingIds((prev) => ({ ...prev, [p.id]: false }));
    }, 800);
  };

  const handleFinalCheckout = async () => {
    setCheckoutLoading(true);
    setCheckoutError(null);

    const shippingMethod =
      localStorage.getItem("spoolio_shipping_method") || "pickup";
    const selectedRelayStr = localStorage.getItem("spoolio_selected_relay");
    const pickupSlot = localStorage.getItem("spoolio_pickup_slot") || null;
    let selectedRelay = null;
    if (selectedRelayStr) {
      try {
        selectedRelay = JSON.parse(selectedRelayStr);
      } catch {
        console.warn("Could not parse saved selected relay");
      }
    }

    const savedPromoStr = localStorage.getItem("spoolio_applied_promo");
    let activePromoCode = appliedPromo?.code || null;
    if (!activePromoCode && savedPromoStr) {
      try {
        const parsed = JSON.parse(savedPromoStr);
        activePromoCode = parsed.code || null;
      } catch {}
    }

    if (hasAdultItems && !adultAgeCertified) {
      setCheckoutError(
        "Veuillez cocher la case « Je certifie avoir 18 ans ou plus » pour continuer."
      );
      setCheckoutLoading(false);
      return;
    }

    const savedGiftCardStr = localStorage.getItem("spoolio_applied_gift_card");
    let activeGiftCardCode = appliedGiftCard?.code || null;
    if (!activeGiftCardCode && savedGiftCardStr) {
      try {
        const parsed = JSON.parse(savedGiftCardStr);
        activeGiftCardCode = parsed.code || null;
      } catch (e) {}
    }

    // Send ONLY identifiers, options, quantities, shipping & codes (never a trusted billing price)
    const sanitizedItems = cartItems.map((item) => ({
      id: item.id,
      productId: item.productId,
      slug: item.slug,
      quantity: item.quantity,
      selectedOptions: item.selectedOptions || {},
      displayedPrice: item.price,
      ...(item.isPack ? { isPack: true, packId: item.packId } : {}),
      ...(item.isCustomOrder
        ? { isCustomOrder: true, customOrderToken: item.customOrderToken }
        : {}),
      ...(item.isLoyaltyReward
        ? {
            isLoyaltyReward: true,
            rewardPointsCost: item.rewardPointsCost,
            loyaltyCardId: item.loyaltyCardId,
          }
        : {}),
      ...(item.productId === -3 ? { donationAmount: item.price } : {}),
    }));

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: sanitizedItems,
          shippingMethod,
          selectedRelay,
          pickupSlot,
          promoCode: activePromoCode,
          giftCardCode: activeGiftCardCode,
          adultAgeCertified: hasAdultItems ? adultAgeCertified : undefined,
        }),
      });

      const data = await res.json();
      if (res.status === 409 && data.priceChanged && Array.isArray(data.updatedItems)) {
        syncItemPrices(data.updatedItems);
        setCheckoutError(
          data.error ||
            "Un ou plusieurs prix ont changé. Ton panier a été mis à jour : vérifie le nouveau total avant de payer."
        );
        setCheckoutLoading(false);
        return;
      }

      if (!res.ok) {
        throw new Error(
          data.error ||
            "Une erreur est survenue lors de l'initialisation de la commande."
        );
      }

      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error("L'URL de paiement est introuvable.");
      }
    } catch (e: any) {
      setCheckoutError(
        e.message || "Erreur de connexion avec la passerelle Stripe."
      );
      setCheckoutLoading(false);
    }
  };

  if (cartItems.length === 0) {
    return null;
  }

  const threshold = shippingConfig.freeShippingThreshold;
  const isFreeShipping =
    cartTotal >= threshold || appliedPromo?.discountType === "free_shipping";
  const missingAmount = Math.max(0, threshold - cartTotal);
  const progressPercent = isFreeShipping
    ? 100
    : threshold > 0
      ? Math.min((cartTotal / threshold) * 100, 100)
      : 100;

  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col justify-between selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      {/* En-tête sobre avec logo noir */}
      <header className="h-20 w-full border-b-2 border-[#0D0D0D] bg-[#FFF8EC] flex items-center justify-between max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
        <Link
          href="/panier"
          className="text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D] hover:text-[#FF5500] underline underline-offset-4"
        >
          Retour au panier
        </Link>
        <Link href="/" className="flex items-center justify-center no-invert">
          <Image
            src="/images/logo-spoolio-eyes.png"
            alt="Spoolio Logo"
            width={130}
            height={38}
            className="h-8 w-auto object-contain"
            priority
          />
        </Link>
        <span className="text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D] hidden sm:inline">
          Paiement Stripe
        </span>
      </header>

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-10 sm:py-12">
        {/* Fil d'étapes sobre */}
        <ol
          aria-label="Étapes de commande"
          className="flex flex-wrap items-center gap-3 text-xs font-black uppercase tracking-[0.06em] pb-6 mb-8 border-b-2 border-[#0D0D0D]"
        >
          <li className="text-[#0D0D0D]/65">1. Panier</li>
          <li aria-hidden="true">/</li>
          <li className="text-[#FF5500]">2. Dernier ajout</li>
          <li aria-hidden="true">/</li>
          <li className="text-[#0D0D0D]/65">3. Paiement sécurisé</li>
        </ol>

        <div className="flex flex-col lg:flex-row gap-8 items-start">
          {/* Colonne gauche : jauge livraison + 3 suggestions */}
          <div className="flex-1 w-full min-w-0 space-y-6">
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-[-0.025em] text-[#0D0D0D]">
                Vous aimeriez peut-être aussi...
              </h1>
              <p className="text-sm font-medium text-[#0D0D0D]/80 leading-relaxed max-w-2xl">
                Profitez-en pour ajouter une touche de fun à votre colis ! Aucun frais de port supplémentaire ne s&apos;appliquera pour ces objets.
              </p>
            </div>

            {/* Jauge livraison offerte */}
            <div className="w-full bg-white border-2 border-[#0D0D0D] p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold">
                {!isFreeShipping ? (
                  <span>
                    Plus que{" "}
                    <strong className="font-black text-[#FF5500]">
                      {missingAmount.toFixed(2).replace(".", ",")} €
                    </strong>{" "}
                    pour profiter de la{" "}
                    <strong className="font-black text-[#0D0D0D]">livraison offerte</strong> !
                  </span>
                ) : (
                  <span className="font-black uppercase text-[#0D0D0D]">
                    Livraison offerte active
                  </span>
                )}
                <span className="text-xs font-black uppercase tabular-nums text-[#0D0D0D] shrink-0">
                  {isFreeShipping ? "Offerte" : `${Math.round(progressPercent)}%`}
                </span>
              </div>
              <div
                className="w-full h-3 border-2 border-[#0D0D0D] bg-[#FFF8EC] overflow-hidden"
                role="progressbar"
                aria-valuenow={Math.round(progressPercent)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full"
                  style={{
                    width: `${progressPercent}%`,
                    backgroundColor: isFreeShipping ? "#0D0D0D" : "#FF5500",
                  }}
                />
              </div>
            </div>

            {/* Grille des suggestions */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {loadingSuggestions ? (
                <div className="sm:col-span-3 bg-white border-2 border-[#0D0D0D] p-10 text-center text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D]">
                  Chargement des suggestions...
                </div>
              ) : suggestions.length === 0 ? (
                <div className="sm:col-span-3 bg-white border-2 border-[#0D0D0D] p-10 text-center text-xs font-semibold text-[#0D0D0D]/75">
                  Aucune suggestion supplémentaire pour le moment.
                </div>
              ) : (
                suggestions.map((p) => {
                  const isAdding = addingIds[p.id];
                  const alreadyInCart = cartItems.some(
                    (item) => String(item.productId) === String(p.id)
                  );
                  const price = parseFloat(p.price);

                  return (
                    <div
                      key={p.id}
                      className="bg-white border-2 border-[#0D0D0D] flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative aspect-square w-full bg-white border-b-2 border-[#0D0D0D] overflow-hidden">
                          <Image
                            src={p.images[0]?.src || "/images/figma_keychains.jpg"}
                            alt={p.images[0]?.alt || p.name}
                            fill
                            className="object-cover no-invert"
                            sizes="(max-width: 640px) 100vw, 25vw"
                          />
                        </div>

                        <div className="p-4 space-y-1.5">
                          <h2 className="font-black uppercase text-sm text-[#0D0D0D] leading-snug">
                            {p.name}
                          </h2>
                          <p className="text-xs font-medium text-[#0D0D0D]/75 line-clamp-2 leading-snug">
                            {p.short_description?.replace(/<[^>]*>/g, "") ||
                              "Objet fun imprimé en 3D."}
                          </p>
                          <p className="text-base font-black tabular-nums text-[#0D0D0D] pt-1">
                            {price.toFixed(2).replace(".", ",")} €
                          </p>
                        </div>
                      </div>

                      <div className="p-4 pt-0">
                        <button
                          type="button"
                          onClick={() => handleAddSuggestion(p)}
                          disabled={alreadyInCart || isAdding}
                          className={`no-invert w-full h-11 flex items-center justify-center gap-1.5 border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.05em] transition-colors ${
                            alreadyInCart
                              ? "bg-[#FFF8EC] text-[#0D0D0D] cursor-not-allowed"
                              : isAdding
                                ? "bg-[#FFF8EC] text-[#0D0D0D] cursor-wait"
                                : "bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] cursor-pointer"
                          }`}
                          style={
                            !alreadyInCart && !isAdding
                              ? { color: "#FFF8EC" }
                              : undefined
                          }
                        >
                          {alreadyInCart ? (
                            <>
                              <Check className="w-4 h-4" aria-hidden="true" />
                              <span>Ajouté au colis</span>
                            </>
                          ) : isAdding ? (
                            <span>Ajout...</span>
                          ) : (
                            <span style={{ color: "#FFF8EC" }}>Ajouter au colis</span>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Colonne droite : Total + Paiement (sticky desktop, toujours visible) */}
          <div className="w-full lg:w-[400px] shrink-0 lg:sticky lg:top-8 bg-white border-2 border-[#0D0D0D] p-5 sm:p-6 space-y-5">
            <h2 className="text-sm sm:text-base font-black uppercase tracking-[0.05em] pb-3 border-b-2 border-[#0D0D0D] text-[#0D0D0D]">
              Récapitulatif
            </h2>

            <div className="flex flex-col gap-2.5 text-xs sm:text-sm font-semibold pb-4 border-b-2 border-[#0D0D0D]">
              <div className="flex items-center justify-between">
                <span>Sous-total</span>
                <span className="font-black tabular-nums">
                  {cartTotal.toFixed(2).replace(".", ",")} €
                </span>
              </div>

              {appliedPromo &&
                (discountAmount > 0 ||
                  appliedPromo.discountType === "free_shipping") && (
                  <div className="flex items-center justify-between bg-[#FFF8EC] border-2 border-[#0D0D0D] px-3 py-2 font-black">
                    <span>Remise ({appliedPromo.code})</span>
                    <span className="tabular-nums text-[#FF5500]">
                      {appliedPromo.discountType === "free_shipping"
                        ? "Port offert"
                        : `-${discountAmount.toFixed(2).replace(".", ",")} €`}
                    </span>
                  </div>
                )}

              <div className="flex items-center justify-between">
                <span>Frais de livraison</span>
                <span className="font-black tabular-nums">
                  {shippingCost === 0
                    ? "Offert"
                    : `${shippingCost.toFixed(2).replace(".", ",")} €`}
                </span>
              </div>

              <div className="flex items-baseline justify-between pt-3 border-t-2 border-[#0D0D0D]">
                <span className="text-xs font-black uppercase tracking-[0.06em]">
                  Total final
                </span>
                <span className="font-black text-2xl tabular-nums text-[#0D0D0D]">
                  {cartTotalWithShipping.toFixed(2).replace(".", ",")} €
                </span>
              </div>
            </div>

            {hasAdultItems && (
              <div className="border-2 border-[#0D0D0D] bg-[#FFF8EC] p-3.5 text-left">
                <label
                  htmlFor="adult-age-cert"
                  className="flex items-start gap-3 cursor-pointer select-none"
                >
                  <input
                    id="adult-age-cert"
                    type="checkbox"
                    checked={adultAgeCertified}
                    onChange={(e) => {
                      setAdultAgeCertified(e.target.checked);
                      if (e.target.checked) setCheckoutError(null);
                    }}
                    required
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[#0D0D0D] cursor-pointer"
                  />
                  <span className="text-xs font-bold text-[#0D0D0D] leading-snug">
                    Je certifie avoir 18 ans ou plus
                    <span className="block text-[11px] font-medium text-[#0D0D0D]/75 mt-0.5">
                      Obligatoire car votre panier contient au moins un article réservé aux adultes.
                    </span>
                  </span>
                </label>
              </div>
            )}

            {checkoutError && <NbAlert variant="error">{checkoutError}</NbAlert>}

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={handleFinalCheckout}
                disabled={checkoutLoading || (hasAdultItems && !adultAgeCertified)}
                className="w-full h-14 px-5 flex items-center justify-center gap-2 text-sm font-black uppercase tracking-[0.05em] text-[#0D0D0D] hover:text-[#FFF8EC] bg-[#FF5500] hover:bg-[#0D0D0D] disabled:opacity-45 border-2 border-[#0D0D0D] transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
              >
                {checkoutLoading ? (
                  <span>Connexion à Stripe...</span>
                ) : (
                  <>
                    <span>
                      Payer ma commande (
                      {cartTotalWithShipping.toFixed(2).replace(".", ",")} €)
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleFinalCheckout}
                disabled={checkoutLoading || (hasAdultItems && !adultAgeCertified)}
                className="text-xs font-bold text-[#0D0D0D] hover:text-[#FF5500] underline underline-offset-4 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Non merci, procéder directement au paiement
              </button>
            </div>

            <p className="text-[11px] font-semibold text-[#0D0D0D]/75 text-center leading-normal">
              Paiement chiffré et sécurisé par Stripe. {MANUFACTURING_LEAD_TIME_LABEL}.
            </p>
          </div>
        </div>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
