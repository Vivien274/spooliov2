"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart, SelectedRelay, CartItem } from "@/context/CartContext";
import CartCrossSell from "@/components/CartCrossSell";
import { NbAlert } from "@/components/ui/nb";
import { calculateLoyaltyPoints } from "@/lib/loyaltyPoints";
import {
  getShortProductName,
  formatPackLine,
  formatDisplayOptions,
} from "@/lib/cartItemDisplay";
import { Tag, X, Gift, Mail, ChevronDown, ArrowRight, ShoppingBag, Plus, Minus, Trash2 } from "lucide-react";

function getCartItemHref(item: CartItem): string | null {
  if (item.slug === "tombola") return "/tombola";
  if (item.slug === "calendrier-avent") return "/calendrier-avent";
  if (item.slug === "clicker-mecanique-sur-mesure") {
    return item.selectedOptions._configUrl || "/createur-cliqueur";
  }
  if (item.isPack) return `/product/${item.slug}`;
  if (item.productId < 0) return null;
  return item.isAdult
    ? `/pas-devant-mamie/${item.slug}`
    : `/product/${item.slug}`;
}

export default function PanierClient() {
  const {
    cartItems,
    addToCart,
    updateQuantity,
    removeFromCart,
    cartTotal,
    shippingMethod,
    setShippingMethod,
    selectedRelay,
    setSelectedRelay,
    shippingCost,
    cartTotalWithShipping,
    appliedPromo,
    discountAmount,
    applyPromoCode,
    removePromoCode,
    appliedGiftCard,
    giftCardDiscount,
    giftCardError,
    applyGiftCardCode,
    removeGiftCardCode,
    shippingConfig,
  } = useCart();

  const router = useRouter();
  const [checkoutLoading, setCheckoutLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [pickupSlot, setPickupSlot] = useState<string>("");
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);

  // Promo code UI states
  const [promoInput, setPromoInput] = useState<string>("");
  const [promoLoading, setPromoLoading] = useState<boolean>(false);
  const [promoMessage, setPromoMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const pointsEarned = calculateLoyaltyPoints(cartItems);

  const hasAdventCalendar = cartItems.some(
    (item) =>
      item.slug === "calendrier-avent" ||
      item.productId === 202612 ||
      (item.name && item.name.toLowerCase().includes("calendrier de l'avent")) ||
      (item.name && item.name.toLowerCase().includes("calendrier de l’avent"))
  );

  // Force pickup only when cart contains an Advent Calendar
  useEffect(() => {
    if (hasAdventCalendar && shippingMethod !== "pickup") {
      setShippingMethod("pickup");
      setSelectedRelay(null);
    }
  }, [hasAdventCalendar, shippingMethod, setShippingMethod, setSelectedRelay]);

  // Point Relais search UI states
  const [postalCode, setPostalCode] = useState<string>("");
  const [relays, setRelays] = useState<SelectedRelay[]>([]);
  const [loadingRelays, setLoadingRelays] = useState<boolean>(false);
  const [relayError, setRelayError] = useState<string | null>(null);

  // Newsletter -10% 1ère commande card states
  const [newsletterChecked, setNewsletterChecked] = useState<boolean>(false);
  const [newsletterAlreadySubscribed, setNewsletterAlreadySubscribed] = useState<boolean>(false);
  const [newsletterEmail, setNewsletterEmail] = useState<string>("");
  const [newsletterLoading, setNewsletterLoading] = useState<boolean>(false);
  const [newsletterSubmitted, setNewsletterSubmitted] = useState<boolean>(false);
  const [newsletterError, setNewsletterError] = useState<string | null>(null);
  const [showDiscountSection, setShowDiscountSection] = useState<boolean>(false);

  useEffect(() => {
    try {
      if (localStorage.getItem("spoolio_newsletter_subscribed") === "true") {
        setNewsletterAlreadySubscribed(true);
      }
    } catch {}
    setNewsletterChecked(true);
  }, []);

  const handleCartNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterError(null);
    const cleanEmail = newsletterEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setNewsletterError("Merci d'indiquer une adresse email valide.");
      return;
    }
    setNewsletterLoading(true);
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          tag: "newsletter",
          tags: ["newsletter", "panier"],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Une erreur est survenue.");
      }
      setNewsletterSubmitted(true);
      setNewsletterEmail("");
      try {
        localStorage.setItem("spoolio_newsletter_subscribed", "true");
      } catch {}
    } catch (err: unknown) {
      setNewsletterError(
        err instanceof Error ? err.message : "Impossible de valider l'inscription."
      );
    } finally {
      setNewsletterLoading(false);
    }
  };
  const [showRelayFinder, setShowRelayFinder] = useState<boolean>(false);

  // Auto-detect promo code from lottery wheel or URL
  useEffect(() => {
    try {
      const activeCode = localStorage.getItem("spoolio_active_promo_code");
      if (activeCode && !appliedPromo) {
        setPromoInput(activeCode);
        applyPromoCode(activeCode).then((res) => {
          if (res.success) {
            setPromoMessage({ type: "success", text: res.message || "Code promo appliqué !" });
          }
        });
      }
    } catch (e) {}
  }, [appliedPromo, applyPromoCode]);

  const handleApplyPromo = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!promoInput.trim()) return;
    setPromoLoading(true);
    setPromoMessage(null);
    const res = await applyPromoCode(promoInput);
    setPromoLoading(false);
    if (res.success) {
      setPromoMessage({ type: "success", text: res.message || "Code promo appliqué !" });
      setPromoInput("");
    } else {
      setPromoMessage({ type: "error", text: res.error || "Code promo invalide." });
    }
  };

  const handleRemovePromo = () => {
    removePromoCode();
    setPromoMessage(null);
    setPromoInput("");
  };

  useEffect(() => {
    const savedSlot = localStorage.getItem("spoolio_pickup_slot");

    const fetchSlots = async () => {
      try {
        const res = await fetch("/api/pickup-slots");
        if (res.ok) {
          const data = await res.json();
          const activeSlots = data.slots || [];
          setAvailableSlots(activeSlots);
          
          // Validate that the saved slot is still active and valid
          if (savedSlot) {
            if (activeSlots.includes(savedSlot)) {
              setPickupSlot(savedSlot);
            } else {
              console.log("[Pickup Validation] Saved slot is obsolete or has been deleted. Clearing...");
              localStorage.removeItem("spoolio_pickup_slot");
              setPickupSlot("");
            }
          }
        }
      } catch (err) {
        console.error("Failed to load available pickup slots:", err);
      }
    };
    fetchSlots();
  }, []);

  useEffect(() => {
    if (relays.length === 0) return;

    let mapInstance: any = null;

    // Helper to load Leaflet stylesheet
    const loadStylesheet = () => {
      if (document.getElementById("leaflet-css")) return Promise.resolve();
      return new Promise<void>((resolve) => {
        const link = document.createElement("link");
        link.id = "leaflet-css";
        link.rel = "stylesheet";
        link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
        link.onload = () => resolve();
        document.head.appendChild(link);
      });
    };

    // Helper to load Leaflet script
    const loadScript = () => {
      if ((window as any).L) return Promise.resolve((window as any).L);
      return new Promise<any>((resolve) => {
        const script = document.createElement("script");
        script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
        script.onload = () => resolve((window as any).L);
        document.head.appendChild(script);
      });
    };

    Promise.all([loadStylesheet(), loadScript()]).then(([_, L]) => {
      if (!L) return;
      const mapContainer = document.getElementById("panier-relay-map");
      if (!mapContainer) return;

      // Clean up previous map if it exists
      if ((window as any)._spoolioPanierMap) {
        try {
          (window as any)._spoolioPanierMap.remove();
        } catch (e) {
          console.warn("Error cleaning previous map:", e);
        }
      }

      // Initialize map centered on first relay coordinates (or default)
      const firstRelay = relays[0];
      const defaultLat = firstRelay?.latitude ? parseFloat(firstRelay.latitude) : 50.7667;
      const defaultLng = firstRelay?.longitude ? parseFloat(firstRelay.longitude) : 3.0075;

      const map = L.map("panier-relay-map", {
        center: [defaultLat, defaultLng],
        zoom: 13,
        zoomControl: true
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      }).addTo(map);

      // Store map instance globally
      (window as any)._spoolioPanierMap = map;
      mapInstance = map;

      const customIcon = L.icon({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
      });

      const group: any[] = [];

      relays.forEach((r) => {
        if (!r.latitude || !r.longitude) return;
        const lat = parseFloat(r.latitude);
        const lng = parseFloat(r.longitude);
        const marker = L.marker([lat, lng], { icon: customIcon }).addTo(map);
        
        group.push([lat, lng]);

        const popupContent = document.createElement("div");
        popupContent.className = "text-black font-sans p-1";
        popupContent.style.color = "#111";
        popupContent.innerHTML = `
          <strong style="display: block; font-size: 13px; font-weight: 800; color: #111; margin-bottom: 2px;">${r.name}</strong>
          <span style="display: block; font-size: 11px; color: #555; margin-top: 2px;">${r.address}</span>
          <span style="display: block; font-size: 11px; color: #555;">${r.cp} ${r.ville}</span>
          <button id="panier-select-relay-${r.id}" style="margin-top: 8px; width: 100%; display: block; background-color: #ff4f00; color: white; font-weight: bold; border: none; padding: 6px 8px; border-radius: 6px; font-size: 10px; cursor: pointer; text-transform: uppercase; text-align: center;">
            Sélectionner ce relais
          </button>
        `;

        marker.bindPopup(popupContent);

        marker.on("popupopen", () => {
          const btn = document.getElementById(`panier-select-relay-${r.id}`);
          if (btn) {
            btn.onclick = () => {
              setSelectedRelay(r);
              setShowRelayFinder(false);
              setRelays([]);
              map.closePopup();
            };
          }
        });
      });

      if (group.length > 0) {
        map.fitBounds(group, { padding: [30, 30] });
      }
    });

    return () => {
      if (mapInstance) {
        try {
          mapInstance.remove();
        } catch (e) {
          console.warn("Error destroying Leaflet map instance:", e);
        }
        (window as any)._spoolioPanierMap = null;
      }
    };
  }, [relays]);

  const handleSearchRelays = async () => {
    if (!postalCode || postalCode.length < 3) {
      setRelayError("Veuillez saisir un code postal valide.");
      return;
    }
    setLoadingRelays(true);
    setRelayError(null);
    setRelays([]);
    try {
      const res = await fetch(`/api/shipping/relays?cp=${postalCode}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erreur de chargement des points relais.");
      }
      setRelays(data.relays || []);
      if (data.relays?.length === 0) {
        setRelayError("Aucun point relais trouvé pour ce code postal.");
      }
    } catch (e: any) {
      setRelayError(e.message || "Erreur réseau.");
    } finally {
      setLoadingRelays(false);
    }
  };

  const handleCheckout = async () => {
    if (shippingMethod === "relay" && !selectedRelay) {
      setError("Veuillez sélectionner un Point Relais de livraison pour votre colis.");
      return;
    }

    setCheckoutLoading(true);
    setError(null);
    try {
      localStorage.setItem("spoolio_shipping_method", shippingMethod);
      if (shippingMethod === "relay" && selectedRelay) {
        localStorage.setItem("spoolio_selected_relay", JSON.stringify(selectedRelay));
      } else {
        localStorage.removeItem("spoolio_selected_relay");
      }

      localStorage.removeItem("spoolio_pickup_slot");

      router.push("/upsell");
    } catch (err: any) {
      setError("Une erreur est survenue lors de la redirection.");
    } finally {
      setCheckoutLoading(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-16 px-6 font-be-vietnam bg-white border-2 border-[#0D0D0D] max-w-xl mx-auto">
        <div className="w-16 h-16 bg-[#FFF8EC] border-2 border-[#0D0D0D] flex items-center justify-center mb-5 text-[#0D0D0D]">
          <ShoppingBag className="w-7 h-7" aria-hidden="true" />
        </div>
        <h2 className="text-xl font-black uppercase tracking-[-0.02em] text-[#0D0D0D]">
          Votre panier est vide
        </h2>
        <p className="text-sm font-medium text-[#0D0D0D]/80 mt-2 max-w-sm leading-relaxed">
          Ajoutez des fidgets originaux et écoresponsables de notre collection pour continuer.
        </p>
        <Link
          href="/boutique"
          className="no-invert mt-6 h-12 px-7 inline-flex items-center justify-center text-xs font-black text-[#FFF8EC] bg-[#0D0D0D] hover:bg-[#FF5500] border-2 border-[#0D0D0D] transition-colors cursor-pointer uppercase tracking-[0.06em]"
          style={{ color: "#FFF8EC" }}
        >
          <span style={{ color: "#FFF8EC" }}>Retourner à la boutique</span>
        </Link>
      </div>
    );
  }

  const normalTotal = cartItems
    .filter((item) => item.productId > 0)
    .reduce((acc, item) => acc + parseFloat(item.price) * item.quantity, 0);

  const expectedRoundUp = Math.ceil(normalTotal) - normalTotal === 0 ? 1.00 : Math.ceil(normalTotal) - normalTotal;
  const hasRoundUp = cartItems.some((item) => item.productId === -1);
  const hasCoffee = cartItems.some((item) => item.productId === -2);

  const handleToggleRoundUp = () => {
    if (hasRoundUp) {
      const item = cartItems.find((i) => i.productId === -1);
      if (item) removeFromCart(item.id);
    } else {
      addToCart({
        productId: -1,
        name: "Arrondi Solidaire 🌾",
        price: expectedRoundUp.toFixed(2),
        slug: "donation-roundup",
        selectedOptions: {},
        image: ""
      }, 1, false);
    }
  };

  const handleToggleCoffee = () => {
    if (hasCoffee) {
      const item = cartItems.find((i) => i.productId === -2);
      if (item) removeFromCart(item.id);
    } else {
      addToCart({
        productId: -2,
        name: "Un café pour l'atelier ☕",
        price: "2.00",
        slug: "donation-coffee",
        selectedOptions: {},
        image: ""
      }, 1, false);
    }
  };

  const freeThreshold = shippingConfig.freeShippingThreshold || 0;
  const remainingForFreeShipping = Math.max(0, freeThreshold - cartTotal);
  const freeShippingProgress = freeThreshold > 0 ? Math.min(100, Math.round((cartTotal / freeThreshold) * 100)) : 0;
  const isFreeShippingUnlocked = freeThreshold > 0 && remainingForFreeShipping <= 0;
  const isDiscountExpanded =
    showDiscountSection ||
    Boolean(appliedPromo) ||
    Boolean(appliedGiftCard) ||
    newsletterSubmitted ||
    Boolean(promoMessage) ||
    Boolean(giftCardError);

  return (
    <div className="w-full flex flex-col lg:flex-row gap-10 font-be-vietnam items-start text-[#0D0D0D]">
      {/* Colonne Gauche : Livraison offerte + Articles allégés + Suggestions + Soutien */}
      <div className="flex-1 flex flex-col gap-8 w-full min-w-0">
        {/* Jauge Livraison Offerte (même logique allégée que le panier latéral) */}
        {!hasAdventCalendar && freeThreshold > 0 && (
          <div className="pb-4 border-b-2 border-[#0D0D0D]">
            {!isFreeShippingUnlocked ? (
              <div className="space-y-2">
                <p className="text-xs sm:text-sm font-semibold text-[#0D0D0D]">
                  Plus que{" "}
                  <strong className="font-black text-[#FF5500]">
                    {remainingForFreeShipping.toFixed(2).replace(".", ",")} €
                  </strong>{" "}
                  pour la livraison offerte
                </p>
                <div
                  className="w-full h-2 border border-[#0D0D0D] bg-white overflow-hidden"
                  role="progressbar"
                  aria-valuenow={freeShippingProgress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Progression vers la livraison offerte"
                >
                  <div
                    className="h-full bg-[#FF5500]"
                    style={{
                      width: `${Math.max(freeShippingProgress > 0 ? 3 : 0, freeShippingProgress)}%`,
                    }}
                  />
                </div>
              </div>
            ) : (
              <p className="text-xs sm:text-sm font-extrabold text-[#0D0D0D]">
                Livraison offerte
              </p>
            )}
          </div>
        )}

        {/* Liste des articles (allégée, sans cadres inutiles, traits fins 1px) */}
        <div>
          <ul className="divide-y divide-[#0D0D0D]/20">
            {cartItems.map((item) => {
              const shortName = getShortProductName(item.name);
              const optionsLine = item.isPack
                ? formatPackLine(item, shortName)
                : formatDisplayOptions(item);
              const href = getCartItemHref(item);
              const isFree =
                item.isLoyaltyReward || parseFloat(item.price) === 0;
              const lineTotal = (parseFloat(item.price) * item.quantity)
                .toFixed(2)
                .replace(".", ",");

              const nameNode =
                shortName !== item.name ? (
                  <>
                    <span aria-hidden="true">{shortName}</span>
                    <span className="sr-only">{item.name}</span>
                  </>
                ) : (
                  item.name
                );

              return (
                <li
                  key={item.id}
                  className="flex items-start gap-4 py-3.5 first:pt-0"
                >
                  {/* Image 72 px, sans contour */}
                  <div className="relative w-[72px] h-[72px] overflow-hidden shrink-0 bg-white flex items-center justify-center text-[11px] font-black uppercase text-[#0D0D0D]">
                    {item.productId === -1 ? (
                      <span>Don</span>
                    ) : item.productId === -2 ? (
                      <span>Café</span>
                    ) : item.isCustomOrder && !item.image ? (
                      <span>3D</span>
                    ) : (item.slug === "clicker-mecanique-sur-mesure" || !item.image) &&
                      (!item.image || item.image.includes("clicker-sur-mesure-thumb.jpg")) ? (
                      <span>3D</span>
                    ) : item.image ? (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="72px"
                        unoptimized={
                          Boolean(item.isAdult) ||
                          item.image.startsWith("data:") ||
                          item.image.startsWith("/api/product-image/")
                        }
                        className="object-cover no-invert"
                      />
                    ) : (
                      <span>3D</span>
                    )}
                  </div>

                  {/* 2 ou 3 lignes compactes */}
                  <div className="flex-1 flex flex-col min-w-0">
                    {/* Ligne 1 : nom court à gauche, prix à droite */}
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="text-sm sm:text-base font-extrabold text-[#0D0D0D] leading-snug truncate">
                        {href ? (
                          <Link
                            href={href}
                            className="hover:text-[#FF5500] transition-colors"
                          >
                            {nameNode}
                          </Link>
                        ) : (
                          <span>{nameNode}</span>
                        )}
                      </h3>

                      <span className="text-sm sm:text-base font-extrabold tabular-nums text-[#0D0D0D] shrink-0">
                        {isFree ? "Offert" : `${lineTotal} €`}
                      </span>
                    </div>

                    {/* Ligne 2 : options sur une ligne ou résumé pack en 1 ligne */}
                    {optionsLine && (
                      <p className="text-xs font-medium text-[#0D0D0D]/70 leading-tight mt-0.5 truncate">
                        {optionsLine}
                      </p>
                    )}

                    {item.slug === "clicker-mecanique-sur-mesure" && (
                      <Link
                        href={item.selectedOptions._configUrl || "/createur-cliqueur"}
                        className="inline-flex items-center text-xs font-bold text-[#0D0D0D] hover:text-[#FF5500] underline underline-offset-2 mt-1 w-fit"
                      >
                        Modifier ma création 3D
                      </Link>
                    )}

                    {/* Ligne 3 : quantité compacte + corbeille (zones tactiles 44px) */}
                    <div className="flex items-center justify-between mt-1 -ml-2 -mb-1.5">
                      {item.productId < 0 && !item.isPack && !item.isCustomOrder ? (
                        <span className="text-xs font-semibold text-[#0D0D0D]/70 pl-2 py-2">
                          Soutien libre
                        </span>
                      ) : (
                        <div className="inline-flex items-center text-[#0D0D0D]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            aria-label={`Diminuer la quantité de ${item.name}`}
                            className="w-11 h-11 flex items-center justify-center text-[#0D0D0D] hover:text-[#FF5500] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0D0D0D]"
                          >
                            <span className="w-7 h-7 border border-[#0D0D0D] bg-white flex items-center justify-center">
                              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                            </span>
                          </button>
                          <span className="min-w-[20px] text-center font-extrabold text-xs tabular-nums text-[#0D0D0D]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            aria-label={`Augmenter la quantité de ${item.name}`}
                            className="w-11 h-11 flex items-center justify-center text-[#0D0D0D] hover:text-[#FF5500] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0D0D0D]"
                          >
                            <span className="w-7 h-7 border border-[#0D0D0D] bg-white flex items-center justify-center">
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            </span>
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        aria-label="Supprimer"
                        title="Supprimer"
                        className="w-11 h-11 -mr-2 flex items-center justify-center text-[#0D0D0D]/70 hover:text-[#FF5500] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0D0D0D]"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Suggestions 1-Click */}
        <div className="pt-6 border-t-2 border-[#0D0D0D]">
          <CartCrossSell variant="page" />
        </div>

        {/* Section Soutien (Dons) */}
        <div className="pt-6 border-t-2 border-[#0D0D0D]">
          <h2 className="text-xs sm:text-sm font-black text-[#0D0D0D] uppercase tracking-[0.06em] mb-1.5">
            Soutenir l&apos;Atelier Spoolio
          </h2>
          <p className="text-xs font-medium text-[#0D0D0D]/80 mb-4 leading-relaxed">
            Nous fabriquons localement chaque objet en France avec du plastique biodégradable d&apos;origine végétale. Votre soutien finance le fonctionnement des imprimantes 3D et le développement de nouveaux fidgets !
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <button
              onClick={handleToggleRoundUp}
              type="button"
              aria-pressed={hasRoundUp}
              className={`flex flex-col justify-between text-left p-4 border-2 border-[#0D0D0D] cursor-pointer min-h-[100px] transition-colors ${
                hasRoundUp
                  ? "no-invert bg-[#0D0D0D] text-[#FFF8EC]"
                  : "bg-white hover:bg-[#FFF8EC] text-[#0D0D0D]"
              }`}
              style={hasRoundUp ? { color: "#FFF8EC" } : undefined}
            >
              <div className="flex items-start justify-between w-full">
                <span
                  className="text-[11px] font-black uppercase tracking-[0.06em]"
                  style={hasRoundUp ? { color: "#FFF8EC" } : undefined}
                >
                  {hasRoundUp ? "Ajouté" : "Ajouter"}
                </span>
                <span
                  className="font-black text-sm tabular-nums"
                  style={hasRoundUp ? { color: "#FF5500" } : undefined}
                >
                  +{expectedRoundUp.toFixed(2).replace(".", ",")} €
                </span>
              </div>
              <div>
                <span
                  className="font-black uppercase block text-xs leading-snug"
                  style={hasRoundUp ? { color: "#FFF8EC" } : undefined}
                >
                  Arrondir à l&apos;euro supérieur
                </span>
                <span
                  className="text-[11px] font-medium block leading-tight mt-1 opacity-80"
                  style={hasRoundUp ? { color: "#FFF8EC" } : undefined}
                >
                  Soutient l&apos;usage de plastique végétal
                </span>
              </div>
            </button>

            <button
              onClick={handleToggleCoffee}
              type="button"
              aria-pressed={hasCoffee}
              className={`flex flex-col justify-between text-left p-4 border-2 border-[#0D0D0D] cursor-pointer min-h-[100px] transition-colors ${
                hasCoffee
                  ? "no-invert bg-[#0D0D0D] text-[#FFF8EC]"
                  : "bg-white hover:bg-[#FFF8EC] text-[#0D0D0D]"
              }`}
              style={hasCoffee ? { color: "#FFF8EC" } : undefined}
            >
              <div className="flex items-start justify-between w-full">
                <span
                  className="text-[11px] font-black uppercase tracking-[0.06em]"
                  style={hasCoffee ? { color: "#FFF8EC" } : undefined}
                >
                  {hasCoffee ? "Ajouté" : "Ajouter"}
                </span>
                <span
                  className="font-black text-sm tabular-nums"
                  style={hasCoffee ? { color: "#FF5500" } : undefined}
                >
                  +2,00 €
                </span>
              </div>
              <div>
                <span
                  className="font-black uppercase block text-xs leading-snug"
                  style={hasCoffee ? { color: "#FFF8EC" } : undefined}
                >
                  Offrir un café à l&apos;atelier
                </span>
                <span
                  className="text-[11px] font-medium block leading-tight mt-1 opacity-80"
                  style={hasCoffee ? { color: "#FFF8EC" } : undefined}
                >
                  Aide à entretenir nos imprimantes 3D
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Colonne Droite : Livraison + Promo + Récapitulatif (sticky desktop) */}
      <div className="w-full lg:w-[400px] flex flex-col gap-6 shrink-0 lg:sticky lg:top-28">
        {/* Livraison */}
        <div className="w-full space-y-3">
          <h2 className="text-xs sm:text-sm font-black text-[#0D0D0D] uppercase tracking-[0.06em]">
            Livraison &amp; Retrait
          </h2>

          {hasAdventCalendar && (
            <NbAlert variant="warning">
              <strong>Retrait à l&apos;atelier uniquement :</strong> votre panier contient un Calendrier de l&apos;Avent. La livraison n&apos;est plus disponible afin de garantir la remise avant le 1er décembre.
            </NbAlert>
          )}

          <div className="flex flex-col gap-2">
            {[
              {
                id: "pickup",
                name: "Retrait gratuit à l'Atelier / Domicile",
                desc: "Comines, Nord (59560)",
                cost: "Gratuit",
              },
              ...(hasAdventCalendar
                ? []
                : [
                    {
                      id: "relay",
                      name: "Point Relais (Mondial Relay)",
                      desc: "Livraison suivie en point relais",
                      cost:
                        cartTotal >= shippingConfig.freeShippingThreshold
                          ? "Gratuit"
                          : `${shippingConfig.relayShippingCost.toFixed(2).replace(".", ",")} €`,
                    },
                    {
                      id: "home",
                      name: "Colissimo Domicile",
                      desc: "Livraison suivie à domicile",
                      cost:
                        cartTotal >= shippingConfig.freeShippingThreshold
                          ? "Gratuit"
                          : `${shippingConfig.homeShippingCost.toFixed(2).replace(".", ",")} €`,
                    },
                  ]),
            ].map((m) => {
              const active = shippingMethod === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setShippingMethod(m.id as any);
                    if (m.id !== "relay") {
                      setSelectedRelay(null);
                    }
                  }}
                  className={`w-full p-3.5 border-2 border-[#0D0D0D] text-left flex items-start justify-between gap-2 cursor-pointer transition-colors ${
                    active
                      ? "no-invert bg-[#0D0D0D] text-[#FFF8EC]"
                      : "bg-white hover:bg-[#FFF8EC] text-[#0D0D0D]"
                  }`}
                  style={active ? { color: "#FFF8EC" } : undefined}
                >
                  <div className="min-w-0">
                    <span
                      className="text-xs font-black uppercase block leading-tight"
                      style={active ? { color: "#FFF8EC" } : undefined}
                    >
                      {m.name}
                    </span>
                    <span
                      className="text-[11px] font-medium block mt-0.5 leading-tight opacity-80"
                      style={active ? { color: "#FFF8EC" } : undefined}
                    >
                      {m.desc}
                    </span>
                  </div>
                  <span
                    className="text-xs font-black tabular-nums shrink-0"
                    style={active ? { color: "#FF5500" } : undefined}
                  >
                    {m.cost}
                  </span>
                </button>
              );
            })}
          </div>

          {shippingMethod === "pickup" && (
            <div className="border-l-2 border-[#0D0D0D] pl-3.5 py-1 space-y-1">
              <span className="text-xs font-extrabold text-[#0D0D0D] block">
                Retrait à Comines (59560) — sur rendez-vous
              </span>
              <p className="text-xs font-medium text-[#0D0D0D]/80 leading-relaxed">
                Pas besoin de choisir de créneau maintenant : dès que votre commande est prête, je vous contacte par e-mail ou SMS pour vous proposer plusieurs créneaux et convenir ensemble du moment qui vous arrange.
              </p>
            </div>
          )}

          {shippingMethod === "relay" && (
            <div className="border-l-2 border-[#0D0D0D] pl-3.5 py-1 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#0D0D0D]">
                  Sélection du relais
                </span>
                {selectedRelay && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRelay(null);
                      setShowRelayFinder(true);
                    }}
                    className="text-xs text-[#FF5500] font-black uppercase underline underline-offset-2 cursor-pointer"
                  >
                    Changer
                  </button>
                )}
              </div>

              {!selectedRelay || showRelayFinder ? (
                <div className="flex flex-col gap-2.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={5}
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, ""))}
                      placeholder="Code postal (ex: 59560)"
                      aria-label="Code postal pour rechercher un point relais"
                      className="flex-1 h-11 bg-white border-2 border-[#0D0D0D] px-3 text-xs font-semibold text-[#0D0D0D] placeholder:text-[#0D0D0D]/50 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSearchRelays}
                      disabled={loadingRelays}
                      className="no-invert h-11 px-4 bg-[#0D0D0D] text-[#FFF8EC] hover:bg-[#FF5500] disabled:opacity-50 border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.05em] transition-colors cursor-pointer shrink-0"
                      style={{ color: "#FFF8EC" }}
                    >
                      <span style={{ color: "#FFF8EC" }}>
                        {loadingRelays ? "Recherche..." : "Trouver"}
                      </span>
                    </button>
                  </div>

                  {relayError && (
                    <NbAlert variant="error">{relayError}</NbAlert>
                  )}

                  {relays.length > 0 && (
                    <div className="flex flex-col gap-3 pt-2">
                      <div
                        id="panier-relay-map"
                        className="w-full h-[180px] border-2 border-[#0D0D0D] bg-white overflow-hidden relative z-10 no-invert"
                      />

                      <div className="flex flex-col divide-y divide-[#0D0D0D]/20 border border-[#0D0D0D] bg-white max-h-[160px] overflow-y-auto">
                        {relays.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => {
                              setSelectedRelay(r);
                              setShowRelayFinder(false);
                              setRelays([]);
                            }}
                            className="w-full p-2.5 hover:bg-[#FFF8EC] text-left text-xs transition-colors cursor-pointer flex flex-col gap-0.5"
                          >
                            <span className="font-extrabold text-[#0D0D0D] truncate block">
                              {r.name}
                            </span>
                            <span className="text-[11px] font-medium text-[#0D0D0D]/80 truncate block">
                              {r.address}, {r.cp} {r.ville}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-3 bg-white border border-[#0D0D0D] text-xs flex flex-col gap-0.5">
                  <span className="font-extrabold text-[#0D0D0D] truncate block">
                    {selectedRelay.name}
                  </span>
                  <span className="text-[11px] font-medium text-[#0D0D0D]/80 block leading-normal">
                    {selectedRelay.address}, {selectedRelay.cp} {selectedRelay.ville}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Encart Newsletter -10% (sobre, sans cadre lourd) */}
        {newsletterChecked && !newsletterAlreadySubscribed && (!appliedPromo || newsletterSubmitted) && (
          <div className="pt-5 border-t border-[#0D0D0D]/20 w-full space-y-2.5">
            <div className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-[#0D0D0D] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-xs font-medium text-[#0D0D0D] leading-snug">
                <strong className="font-black">-10% sur ta 1ʳᵉ commande :</strong>{" "}
                rejoins le Club Spoolio et reçois ton code par email.
              </p>
            </div>

            {newsletterSubmitted ? (
              <NbAlert variant="success">
                Inscription confirmée ! Vérifie ta boîte mail pour récupérer ton code -10% et l&apos;appliquer ci-dessous.
              </NbAlert>
            ) : (
              <form onSubmit={handleCartNewsletterSubmit} className="flex flex-col gap-2">
                <div className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={newsletterEmail}
                    onChange={(e) => setNewsletterEmail(e.target.value)}
                    placeholder="ton@email.fr"
                    aria-label="Adresse email pour recevoir 10% de remise sur la première commande"
                    className="flex-1 h-11 bg-white border-2 border-[#0D0D0D] px-3 text-xs font-semibold text-[#0D0D0D] placeholder:text-[#0D0D0D]/50 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={newsletterLoading || !newsletterEmail.trim()}
                    className="no-invert h-11 px-4 bg-[#0D0D0D] hover:bg-[#FF5500] disabled:opacity-45 text-[#FFF8EC] border-2 border-[#0D0D0D] font-black uppercase text-xs tracking-[0.04em] transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
                    style={{ color: "#FFF8EC" }}
                  >
                    <span style={{ color: "#FFF8EC" }}>
                      {newsletterLoading ? "..." : "Recevoir -10%"}
                    </span>
                  </button>
                </div>
                {newsletterError && <NbAlert variant="error">{newsletterError}</NbAlert>}
              </form>
            )}
          </div>
        )}

        {/* Section Code Promo & Carte Cadeau (repliable, trait fin) */}
        <div className="border-t border-[#0D0D0D]/20 pt-3 w-full">
          <button
            type="button"
            onClick={() => setShowDiscountSection((prev) => !prev)}
            aria-expanded={isDiscountExpanded}
            aria-controls="cart-discount-panel"
            className="w-full py-2 flex items-center justify-between gap-3 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Tag className="w-4 h-4 text-[#0D0D0D] shrink-0" aria-hidden="true" />
              <span className="text-xs font-black text-[#0D0D0D] uppercase tracking-[0.05em] truncate">
                Code promo ou carte cadeau ?
              </span>
              {(appliedPromo || appliedGiftCard) && (
                <span className="text-[11px] font-black text-[#FF5500] shrink-0">
                  Actif
                </span>
              )}
            </div>
            <ChevronDown
              className={`w-4 h-4 text-[#0D0D0D] shrink-0 transition-transform duration-150 ${
                isDiscountExpanded ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>

          {isDiscountExpanded && (
            <div id="cart-discount-panel" className="pt-3 space-y-4">
              {/* 1. Code Promo */}
              <div>
                <h3 className="text-[11px] font-black text-[#0D0D0D]/75 uppercase tracking-[0.06em] mb-2">
                  Code Promo
                </h3>

                {appliedPromo ? (
                  <div className="flex items-center justify-between gap-3 py-1.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-black text-[#0D0D0D] text-xs tracking-wider">
                          {appliedPromo.code}
                        </span>
                        <span className="text-xs font-black text-[#FF5500]">
                          {appliedPromo.discountType === "percentage"
                            ? `-${appliedPromo.discountValue}%`
                            : appliedPromo.discountType === "fixed"
                              ? `-${appliedPromo.discountValue.toFixed(2).replace(".", ",")} €`
                              : "Livraison offerte"}
                        </span>
                      </div>
                      {appliedPromo.description && (
                        <span className="text-[11px] font-medium text-[#0D0D0D]/75 block truncate mt-0.5">
                          {appliedPromo.description}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={handleRemovePromo}
                      className="w-11 h-11 flex items-center justify-center text-[#0D0D0D]/75 hover:text-[#FF5500] transition-colors cursor-pointer shrink-0"
                      title="Retirer le code"
                      aria-label="Retirer le code promo"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyPromo} className="flex flex-col gap-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                        placeholder="Ex: SPOOLIO10"
                        aria-label="Code promo"
                        className="flex-1 h-11 bg-white border-2 border-[#0D0D0D] px-3 text-xs text-[#0D0D0D] placeholder:text-[#0D0D0D]/50 font-mono uppercase tracking-wider focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={promoLoading || !promoInput.trim()}
                        className="no-invert h-11 px-4 bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] border-2 border-[#0D0D0D] disabled:opacity-45 font-black uppercase text-xs tracking-[0.04em] transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
                        style={{ color: "#FFF8EC" }}
                      >
                        <span style={{ color: "#FFF8EC" }}>
                          {promoLoading ? "..." : "Appliquer"}
                        </span>
                      </button>
                    </div>

                    {promoMessage && (
                      <NbAlert variant={promoMessage.type === "success" ? "success" : "error"}>
                        {promoMessage.text}
                      </NbAlert>
                    )}
                  </form>
                )}
              </div>

              {/* 2. Carte Cadeau */}
              <div className="pt-3 border-t border-[#0D0D0D]/20">
                <h3 className="text-[11px] font-black text-[#0D0D0D]/75 uppercase tracking-[0.06em] flex items-center gap-1.5 mb-2">
                  <Gift className="w-3.5 h-3.5 text-[#0D0D0D]" aria-hidden="true" />
                  <span>Carte Cadeau</span>
                </h3>

                {appliedGiftCard ? (
                  <div className="flex items-center justify-between gap-3 py-1.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-black text-[#0D0D0D] text-xs tracking-wider">
                          {appliedGiftCard.code}
                        </span>
                        <span className="text-xs font-bold text-[#0D0D0D]">
                          Solde : {appliedGiftCard.remainingAmount.toFixed(2).replace(".", ",")} €
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={removeGiftCardCode}
                      className="w-11 h-11 flex items-center justify-center text-[#0D0D0D]/75 hover:text-[#FF5500] transition-colors cursor-pointer shrink-0"
                      title="Retirer la carte cadeau"
                      aria-label="Retirer la carte cadeau"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        id="gift-card-input-panier"
                        placeholder="Ex: SPOOLIO-A8K2-9M4P"
                        aria-label="Code de carte cadeau"
                        className="flex-1 h-11 bg-white border-2 border-[#0D0D0D] px-3 text-xs text-[#0D0D0D] placeholder:text-[#0D0D0D]/50 font-mono uppercase tracking-wider focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const input = document.getElementById(
                            "gift-card-input-panier"
                          ) as HTMLInputElement;
                          if (input && input.value) {
                            await applyGiftCardCode(input.value);
                          }
                        }}
                        className="no-invert h-11 px-4 bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] border-2 border-[#0D0D0D] font-black uppercase text-xs tracking-[0.04em] transition-colors cursor-pointer shrink-0"
                        style={{ color: "#FFF8EC" }}
                      >
                        <span style={{ color: "#FFF8EC" }}>Activer</span>
                      </button>
                    </div>
                    {giftCardError && <NbAlert variant="error">{giftCardError}</NbAlert>}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Récapitulatif & Validation (un seul bloc encadré, un seul bouton orange) */}
        <div className="bg-white border-2 border-[#0D0D0D] p-5 sm:p-6 w-full space-y-4">
          <div className="flex flex-col gap-2 border-b-2 border-[#0D0D0D] pb-4 text-xs sm:text-sm font-semibold text-[#0D0D0D]">
            <div className="flex items-center justify-between">
              <span>Sous-total</span>
              <span className="font-extrabold tabular-nums">
                {cartTotal.toFixed(2).replace(".", ",")} €
              </span>
            </div>

            {appliedPromo && discountAmount > 0 && (
              <div className="flex items-center justify-between font-bold">
                <span>Remise ({appliedPromo.code})</span>
                <span className="tabular-nums text-[#FF5500]">
                  -{discountAmount.toFixed(2).replace(".", ",")} €
                </span>
              </div>
            )}

            {appliedGiftCard && giftCardDiscount > 0 && (
              <div className="flex items-center justify-between font-bold">
                <span>Carte Cadeau ({appliedGiftCard.code})</span>
                <span className="tabular-nums text-[#FF5500]">
                  -{giftCardDiscount.toFixed(2).replace(".", ",")} €
                </span>
              </div>
            )}

            <div className="flex items-center justify-between">
              <span>Frais d&apos;envoi</span>
              <span className="font-extrabold tabular-nums">
                {shippingCost === 0
                  ? "Offert"
                  : `${shippingCost.toFixed(2).replace(".", ",")} €`}
              </span>
            </div>
          </div>

          <div className="flex items-baseline justify-between">
            <span className="text-sm font-black text-[#0D0D0D] uppercase tracking-[0.05em]">
              Total
            </span>
            <span className="text-2xl font-black tabular-nums text-[#0D0D0D]">
              {cartTotalWithShipping.toFixed(2).replace(".", ",")} €
            </span>
          </div>

          {error && <NbAlert variant="error">{error}</NbAlert>}

          <button
            type="button"
            onClick={handleCheckout}
            disabled={checkoutLoading}
            className="w-full h-14 flex items-center justify-center gap-2 text-sm font-black text-[#0D0D0D] hover:text-[#FFF8EC] bg-[#FF5500] hover:bg-[#0D0D0D] disabled:opacity-50 border-2 border-[#0D0D0D] transition-colors cursor-pointer disabled:cursor-not-allowed uppercase tracking-[0.05em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
          >
            {checkoutLoading ? (
              <span>Redirection en cours...</span>
            ) : (
              <>
                <span>Valider la commande</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </button>

          <div className="flex flex-col items-center gap-0.5 text-[11px] font-semibold text-[#0D0D0D]/75 text-center leading-normal">
            {pointsEarned > 0 && (
              <span>
                +{pointsEarned} point{pointsEarned > 1 ? "s" : ""}
              </span>
            )}
            <span>Paiement sécurisé par Stripe. Livraison à domicile ou en point relais.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
