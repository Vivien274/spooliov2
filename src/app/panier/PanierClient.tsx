"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart, SelectedRelay } from "@/context/CartContext";
import CartCrossSell from "@/components/CartCrossSell";
import CartItemRow from "@/components/CartItemRow";
import { NbAlert } from "@/components/ui/nb";
import { calculateLoyaltyPoints } from "@/lib/loyaltyPoints";
import { Tag, X, Gift, ChevronDown, ArrowRight, ShoppingBag } from "lucide-react";

type ShippingChoice = "pickup" | "relay" | "home";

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
  const shippingSectionRef = useRef<HTMLDivElement>(null);

  const [checkoutLoading, setCheckoutLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [pickupSlot, setPickupSlot] = useState<string>("");
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);

  // Aucune livraison n'est présélectionnée à l'arrivée sur la page
  const [chosenShipping, setChosenShipping] = useState<ShippingChoice | null>(null);

  // Promo code UI states
  const [promoInput, setPromoInput] = useState<string>("");
  const [promoLoading, setPromoLoading] = useState<boolean>(false);
  const [promoMessage, setPromoMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [showDiscountSection, setShowDiscountSection] = useState<boolean>(false);

  // Point Relais search UI states
  const [postalCode, setPostalCode] = useState<string>("");
  const [relays, setRelays] = useState<SelectedRelay[]>([]);
  const [loadingRelays, setLoadingRelays] = useState<boolean>(false);
  const [relayError, setRelayError] = useState<string | null>(null);
  const [showRelayFinder, setShowRelayFinder] = useState<boolean>(false);

  // Retire automatiquement tout ancien don lié au bloc "Soutenir l'atelier" retiré
  // afin qu'aucun montant ne puisse rester ajouté au total.
  useEffect(() => {
    const residualDonations = cartItems.filter(
      (item) => item.productId === -1 || item.productId === -2
    );
    if (residualDonations.length > 0) {
      residualDonations.forEach((item) => removeFromCart(item.id));
    }
  }, [cartItems, removeFromCart]);

  const pointsEarned = calculateLoyaltyPoints(cartItems);

  const hasAdventCalendar = cartItems.some(
    (item) =>
      item.slug === "calendrier-avent" ||
      item.productId === 202612 ||
      (item.name && item.name.toLowerCase().includes("calendrier de l'avent")) ||
      (item.name && item.name.toLowerCase().includes("calendrier de l’avent"))
  );

  // Force le retrait uniquement si le panier contient un Calendrier de l'Avent
  useEffect(() => {
    if (hasAdventCalendar) {
      setChosenShipping("pickup");
      if (shippingMethod !== "pickup") {
        setShippingMethod("pickup");
        setSelectedRelay(null);
      }
    }
  }, [hasAdventCalendar, shippingMethod, setShippingMethod, setSelectedRelay]);

  // Code promo éventuel déjà en mémoire (roue / URL)
  useEffect(() => {
    try {
      const activeCode = localStorage.getItem("spoolio_active_promo_code");
      if (activeCode && !appliedPromo) {
        setPromoInput(activeCode);
        applyPromoCode(activeCode).then((res) => {
          if (res.success) {
            setPromoMessage({
              type: "success",
              text: res.message || "Code promo appliqué.",
            });
          }
        });
      }
    } catch {}
  }, [appliedPromo, applyPromoCode]);

  const handleApplyPromo = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!promoInput.trim()) return;
    setPromoLoading(true);
    setPromoMessage(null);
    const res = await applyPromoCode(promoInput);
    setPromoLoading(false);
    if (res.success) {
      setPromoMessage({
        type: "success",
        text: res.message || "Code promo appliqué.",
      });
      setPromoInput("");
    } else {
      setPromoMessage({
        type: "error",
        text: res.error || "Code promo invalide.",
      });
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

          if (savedSlot) {
            if (activeSlots.includes(savedSlot)) {
              setPickupSlot(savedSlot);
            } else {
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

    const loadScript = () => {
      if ((window as any).L) return Promise.resolve((window as any).L);
      return new Promise<any>((resolve) => {
        const script = document.createElement("script");
        script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
        script.onload = () => resolve((window as any).L);
        document.head.appendChild(script);
      });
    };

    Promise.all([loadStylesheet(), loadScript()]).then(([, L]) => {
      if (!L) return;
      const mapContainer = document.getElementById("panier-relay-map");
      if (!mapContainer) return;

      if ((window as any)._spoolioPanierMap) {
        try {
          (window as any)._spoolioPanierMap.remove();
        } catch {}
      }

      const firstRelay = relays[0];
      const defaultLat = firstRelay?.latitude ? parseFloat(firstRelay.latitude) : 50.7667;
      const defaultLng = firstRelay?.longitude ? parseFloat(firstRelay.longitude) : 3.0075;

      const map = L.map("panier-relay-map", {
        center: [defaultLat, defaultLng],
        zoom: 13,
        zoomControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      (window as any)._spoolioPanierMap = map;
      mapInstance = map;

      const customIcon = L.icon({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41],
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
          <button id="panier-select-relay-${r.id}" style="margin-top: 8px; width: 100%; display: block; background-color: #FF5500; color: #0D0D0D; font-weight: 800; border: 2px solid #0D0D0D; padding: 6px 8px; font-size: 10px; cursor: pointer; text-transform: uppercase; text-align: center;">
            Choisir ce relais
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
        } catch {}
        (window as any)._spoolioPanierMap = null;
      }
    };
  }, [relays, setSelectedRelay]);

  const handleSelectShipping = (method: ShippingChoice) => {
    setChosenShipping(method);
    setShippingMethod(method);
    setError(null);
    if (method !== "relay") {
      setSelectedRelay(null);
      setShowRelayFinder(false);
    }
  };

  const handleSearchRelays = async () => {
    if (!postalCode || postalCode.length < 3) {
      setRelayError("Saisis un code postal valide.");
      return;
    }
    setLoadingRelays(true);
    setRelayError(null);
    setRelays([]);
    try {
      const res = await fetch(`/api/shipping/relays?cp=${postalCode}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Impossible de charger les points relais.");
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
    if (!chosenShipping) {
      setError("Choisis un mode de livraison pour continuer.");
      shippingSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      shippingSectionRef.current?.focus();
      return;
    }

    if (chosenShipping === "relay" && !selectedRelay) {
      setError("Choisis un point relais pour recevoir ton colis.");
      shippingSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      return;
    }

    setCheckoutLoading(true);
    setError(null);
    try {
      localStorage.setItem("spoolio_shipping_method", chosenShipping);
      if (chosenShipping === "relay" && selectedRelay) {
        localStorage.setItem("spoolio_selected_relay", JSON.stringify(selectedRelay));
      } else {
        localStorage.removeItem("spoolio_selected_relay");
      }

      localStorage.removeItem("spoolio_pickup_slot");

      router.push("/upsell");
    } catch {
      setError("Une erreur est survenue lors de la redirection.");
    } finally {
      setCheckoutLoading(false);
    }
  };

  // --- Code conservé pour référence (bloc "Soutenir l'atelier" retiré de l'interface) ---
  const normalTotal = cartItems
    .filter((item) => item.productId > 0)
    .reduce((acc, item) => acc + parseFloat(item.price) * item.quantity, 0);

  const expectedRoundUp =
    Math.ceil(normalTotal) - normalTotal === 0
      ? 1.0
      : Math.ceil(normalTotal) - normalTotal;
  const hasRoundUp = cartItems.some((item) => item.productId === -1);
  const hasCoffee = cartItems.some((item) => item.productId === -2);

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleToggleRoundUp = () => {
    if (hasRoundUp) {
      const item = cartItems.find((i) => i.productId === -1);
      if (item) removeFromCart(item.id);
    } else {
      addToCart(
        {
          productId: -1,
          name: "Arrondi Solidaire",
          price: expectedRoundUp.toFixed(2),
          slug: "donation-roundup",
          selectedOptions: {},
          image: "",
        },
        1,
        false
      );
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleToggleCoffee = () => {
    if (hasCoffee) {
      const item = cartItems.find((i) => i.productId === -2);
      if (item) removeFromCart(item.id);
    } else {
      addToCart(
        {
          productId: -2,
          name: "Un café pour l'atelier",
          price: "2.00",
          slug: "donation-coffee",
          selectedOptions: {},
          image: "",
        },
        1,
        false
      );
    }
  };
  // --- Fin du code conservé ---

  if (cartItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-16 px-6 font-be-vietnam max-w-xl mx-auto">
        <div className="w-16 h-16 bg-white border-2 border-[#0D0D0D] flex items-center justify-center mb-5 text-[#0D0D0D]">
          <ShoppingBag className="w-7 h-7" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-black uppercase tracking-[-0.02em] text-[#0D0D0D]">
          Ton panier est vide
        </h1>
        <p className="text-sm font-medium text-[#0D0D0D]/80 mt-2 max-w-sm leading-relaxed">
          Ajoute des objets et fidgets 3D de la boutique pour continuer.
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

  const finalSubtotalAfterDiscounts = Math.max(
    0,
    cartTotal - discountAmount - giftCardDiscount
  );
  const freeThreshold = shippingConfig.freeShippingThreshold || 0;
  const isFreeShippingByPromo =
    shippingConfig.enablePromoFreeShipping &&
    appliedPromo?.discountType === "free_shipping";
  const remainingForFreeShipping = isFreeShippingByPromo
    ? 0
    : Math.max(0, freeThreshold - (cartTotal - discountAmount));
  const freeShippingProgress = isFreeShippingByPromo
    ? 100
    : freeThreshold > 0
      ? Math.min(100, ((cartTotal - discountAmount) / freeThreshold) * 100)
      : 100;
  const isFreeShippingUnlocked =
    freeThreshold > 0 && remainingForFreeShipping <= 0;

  const isDiscountExpanded =
    showDiscountSection ||
    Boolean(appliedPromo) ||
    Boolean(appliedGiftCard) ||
    Boolean(promoMessage) ||
    Boolean(giftCardError);

  const displayedTotal = chosenShipping
    ? cartTotalWithShipping
    : finalSubtotalAfterDiscounts;

  const shippingOptions: {
    id: ShippingChoice;
    name: string;
    cost: string;
  }[] = [
    {
      id: "pickup",
      name: "Retrait à Comines",
      cost: "Gratuit",
    },
    ...(hasAdventCalendar
      ? []
      : ([
          {
            id: "relay",
            name: "Point Relais (Mondial Relay)",
            cost: isFreeShippingUnlocked
              ? "Offert"
              : `${shippingConfig.relayShippingCost.toFixed(2).replace(".", ",")} €`,
          },
          {
            id: "home",
            name: "Colissimo Domicile",
            cost: isFreeShippingUnlocked
              ? "Offert"
              : `${shippingConfig.homeShippingCost.toFixed(2).replace(".", ",")} €`,
          },
        ] as const)),
  ];

  return (
    <div className="w-full flex flex-col lg:flex-row gap-8 lg:gap-12 font-be-vietnam items-start text-[#0D0D0D]">
      {/* Colonne Gauche : sans cadre ni fond blanc */}
      <div className="flex-1 flex flex-col gap-6 w-full min-w-0">
        <div className="border-b-2 border-[#0D0D0D] pb-3">
          <h1 className="font-be-vietnam font-black uppercase text-2xl sm:text-3xl tracking-[-0.025em] text-[#0D0D0D]">
            Mon panier
          </h1>
        </div>

        {/* Articles : même composant que le panier latéral */}
        <ul className="divide-y divide-[#0D0D0D]/20 -mt-3">
          {cartItems.map((item) => (
            <CartItemRow
              key={item.id}
              item={item}
              onUpdateQuantity={updateQuantity}
              onRemove={removeFromCart}
            />
          ))}
        </ul>

        {/* Livraison offerte : barre fine sous le seuil, simple ligne si atteint */}
        {!hasAdventCalendar && freeThreshold > 0 && (
          <div className="pt-4 border-t border-[#0D0D0D]/20">
            {!isFreeShippingUnlocked ? (
              <div className="space-y-1.5">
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
                  aria-valuenow={Math.round(freeShippingProgress)}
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

        {/* Suggestions : 2 objets maximum, jamais déjà dans le panier */}
        <div className="pt-4 border-t border-[#0D0D0D]/20">
          <CartCrossSell variant="page" />
        </div>
      </div>

      {/* Colonne Droite : un seul cadre blanc, fixe au défilement */}
      <aside className="w-full lg:w-[400px] shrink-0 lg:sticky lg:top-24 bg-white border-2 border-[#0D0D0D] p-5 space-y-4">
        {/* Livraison : 3 choix simples, aucun présélectionné */}
        <div
          ref={shippingSectionRef}
          tabIndex={-1}
          className="space-y-2 focus:outline-none"
        >
          <h2 className="text-xs font-black text-[#0D0D0D] uppercase tracking-[0.06em]">
            Livraison
          </h2>

          {hasAdventCalendar && (
            <NbAlert variant="warning">
              Ton panier contient un Calendrier de l&apos;Avent : retrait à Comines uniquement.
            </NbAlert>
          )}

          <div className="flex flex-col gap-1.5">
            {shippingOptions.map((m) => {
              const active = chosenShipping === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectShipping(m.id)}
                  className={`w-full px-3.5 py-3 border-2 border-[#0D0D0D] text-left flex items-center justify-between gap-2 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D] ${
                    active
                      ? "no-invert bg-[#0D0D0D] text-[#FFF8EC]"
                      : "bg-[#FFF8EC] hover:bg-white text-[#0D0D0D]"
                  }`}
                  style={active ? { color: "#FFF8EC" } : undefined}
                >
                  <span
                    className="text-xs font-extrabold leading-tight"
                    style={active ? { color: "#FFF8EC" } : undefined}
                  >
                    {m.name}
                  </span>
                  <span
                    className="text-xs font-black tabular-nums shrink-0"
                    style={active ? { color: "#FFF8EC" } : undefined}
                  >
                    {m.cost}
                  </span>
                </button>
              );
            })}
          </div>

          {chosenShipping === "pickup" && (
            <p className="text-xs font-medium text-[#0D0D0D]/80 leading-relaxed pt-1">
              Dès que ta commande est prête, je te contacte par e-mail ou SMS pour fixer un rendez-vous à Comines (59560).
            </p>
          )}

          {chosenShipping === "relay" && (
            <div className="pt-2 space-y-2.5 border-t border-[#0D0D0D]/15">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#0D0D0D]">
                  Point relais
                </span>
                {selectedRelay && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedRelay(null);
                      setShowRelayFinder(true);
                    }}
                    className="text-xs text-[#FF5500] font-extrabold underline underline-offset-2 cursor-pointer"
                  >
                    Changer
                  </button>
                )}
              </div>

              {!selectedRelay || showRelayFinder ? (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={5}
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, ""))}
                      placeholder="Code postal (ex: 59560)"
                      aria-label="Code postal pour rechercher un point relais"
                      className="nb-field flex-1 h-12 min-h-[48px] bg-white border-2 border-[#0D0D0D] px-3 text-base font-semibold text-[#0D0D0D] placeholder:text-[#0D0D0D]/50"
                    />
                    <button
                      type="button"
                      onClick={handleSearchRelays}
                      disabled={loadingRelays}
                      className="no-invert h-12 px-4 bg-[#0D0D0D] text-[#FFF8EC] hover:bg-[#FF5500] disabled:opacity-50 border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.04em] transition-colors cursor-pointer shrink-0"
                      style={{ color: "#FFF8EC" }}
                    >
                      <span style={{ color: "#FFF8EC" }}>
                        {loadingRelays ? "..." : "Trouver"}
                      </span>
                    </button>
                  </div>

                  {relayError && <NbAlert variant="error">{relayError}</NbAlert>}

                  {relays.length > 0 && (
                    <div className="space-y-2">
                      <div
                        id="panier-relay-map"
                        className="w-full h-[160px] border-2 border-[#0D0D0D] bg-white overflow-hidden relative z-10 no-invert"
                      />
                      <div className="divide-y divide-[#0D0D0D]/20 border border-[#0D0D0D] bg-[#FFF8EC] max-h-[140px] overflow-y-auto">
                        {relays.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => {
                              setSelectedRelay(r);
                              setShowRelayFinder(false);
                              setRelays([]);
                            }}
                            className="w-full p-2.5 hover:bg-white text-left text-xs transition-colors cursor-pointer flex flex-col gap-0.5"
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
                <div className="text-xs leading-snug">
                  <span className="font-extrabold text-[#0D0D0D] block">
                    {selectedRelay.name}
                  </span>
                  <span className="text-[11px] font-medium text-[#0D0D0D]/75 block">
                    {selectedRelay.address}, {selectedRelay.cp} {selectedRelay.ville}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Code promo ou carte cadeau (replié par défaut) */}
        <div className="border-t border-[#0D0D0D]/20 pt-2">
          <button
            type="button"
            onClick={() => setShowDiscountSection((prev) => !prev)}
            aria-expanded={isDiscountExpanded}
            aria-controls="cart-discount-panel"
            className="w-full py-2 flex items-center justify-between gap-2 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Tag className="w-3.5 h-3.5 text-[#0D0D0D] shrink-0" aria-hidden="true" />
              <span className="text-xs font-extrabold text-[#0D0D0D] truncate">
                Code promo ou carte cadeau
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
            <div id="cart-discount-panel" className="pt-2 space-y-3">
              {/* Code promo */}
              {appliedPromo ? (
                <div className="flex items-center justify-between gap-2 py-1">
                  <div className="min-w-0 text-xs">
                    <span className="font-mono font-black text-[#0D0D0D]">
                      {appliedPromo.code}
                    </span>{" "}
                    <span className="font-black text-[#FF5500]">
                      {appliedPromo.discountType === "percentage"
                        ? `-${appliedPromo.discountValue}%`
                        : appliedPromo.discountType === "fixed"
                          ? `-${appliedPromo.discountValue.toFixed(2).replace(".", ",")} €`
                          : "Livraison offerte"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemovePromo}
                    className="w-10 h-10 flex items-center justify-center text-[#0D0D0D]/75 hover:text-[#FF5500] cursor-pointer"
                    aria-label="Retirer le code promo"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyPromo} className="space-y-1.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      placeholder="Code promo"
                      aria-label="Code promo"
                      className="nb-field flex-1 h-12 min-h-[48px] bg-white border-2 border-[#0D0D0D] px-3 text-base text-[#0D0D0D] placeholder:text-[#0D0D0D]/50 font-mono uppercase"
                    />
                    <button
                      type="submit"
                      disabled={promoLoading || !promoInput.trim()}
                      className="no-invert h-12 px-4 bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] border-2 border-[#0D0D0D] disabled:opacity-45 font-black uppercase text-xs cursor-pointer shrink-0"
                      style={{ color: "#FFF8EC" }}
                    >
                      <span style={{ color: "#FFF8EC" }}>
                        {promoLoading ? "..." : "OK"}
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

              {/* Carte cadeau */}
              <div className="pt-2 border-t border-[#0D0D0D]/15">
                {appliedGiftCard ? (
                  <div className="flex items-center justify-between gap-2 py-1">
                    <div className="min-w-0 text-xs">
                      <span className="font-mono font-black text-[#0D0D0D]">
                        {appliedGiftCard.code}
                      </span>{" "}
                      <span className="font-bold text-[#0D0D0D]/75">
                        ({appliedGiftCard.remainingAmount.toFixed(2).replace(".", ",")} €)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={removeGiftCardCode}
                      className="w-10 h-10 flex items-center justify-center text-[#0D0D0D]/75 hover:text-[#FF5500] cursor-pointer"
                      aria-label="Retirer la carte cadeau"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex gap-2">
                      <div className="relative flex-1 flex items-center">
                        <Gift
                          className="w-3.5 h-3.5 text-[#0D0D0D]/55 absolute left-3 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          type="text"
                          id="gift-card-input-panier"
                          placeholder="Carte cadeau"
                          aria-label="Code de carte cadeau"
                          className="nb-field w-full h-12 min-h-[48px] bg-white border-2 border-[#0D0D0D] pl-8 pr-3 text-base text-[#0D0D0D] placeholder:text-[#0D0D0D]/50 font-mono uppercase"
                        />
                      </div>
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
                        className="no-invert h-12 px-4 bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] border-2 border-[#0D0D0D] font-black uppercase text-xs cursor-pointer shrink-0"
                        style={{ color: "#FFF8EC" }}
                      >
                        <span style={{ color: "#FFF8EC" }}>OK</span>
                      </button>
                    </div>
                    {giftCardError && <NbAlert variant="error">{giftCardError}</NbAlert>}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sous-total, livraison, total */}
        <div className="border-t-2 border-[#0D0D0D] pt-3.5 space-y-2 text-xs sm:text-sm font-semibold text-[#0D0D0D]">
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
              <span>Carte cadeau ({appliedGiftCard.code})</span>
              <span className="tabular-nums text-[#FF5500]">
                -{giftCardDiscount.toFixed(2).replace(".", ",")} €
              </span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span>Livraison</span>
            <span className="font-extrabold tabular-nums">
              {!chosenShipping
                ? "À choisir"
                : shippingCost === 0
                  ? "Offert"
                  : `${shippingCost.toFixed(2).replace(".", ",")} €`}
            </span>
          </div>

          <div className="flex items-baseline justify-between pt-2.5 border-t border-[#0D0D0D]/20">
            <span className="text-sm font-black text-[#0D0D0D] uppercase tracking-[0.05em]">
              Total
            </span>
            <span className="text-2xl font-black tabular-nums text-[#0D0D0D]">
              {displayedTotal.toFixed(2).replace(".", ",")} €
            </span>
          </div>
        </div>

        {error && <NbAlert variant="error">{error}</NbAlert>}

        {/* Un seul bouton orange à texte noir */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={handleCheckout}
            disabled={checkoutLoading}
            className="w-full h-12 px-5 flex items-center justify-center gap-2 text-sm font-black text-[#0D0D0D] hover:text-[#FFF8EC] bg-[#FF5500] hover:bg-[#0D0D0D] disabled:opacity-50 border-2 border-[#0D0D0D] transition-colors cursor-pointer disabled:cursor-not-allowed uppercase tracking-[0.05em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
          >
            {checkoutLoading ? (
              <span>Redirection...</span>
            ) : (
              <>
                <span>Passer la commande</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </button>

          {pointsEarned > 0 && (
            <p className="text-[11px] font-semibold text-[#0D0D0D]/75 text-center">
              +{pointsEarned} point{pointsEarned > 1 ? "s" : ""}
            </p>
          )}
        </div>
      </aside>
    </div>
  );
}
