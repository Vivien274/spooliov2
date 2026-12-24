"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import CartCrossSell from "@/components/CartCrossSell";
import { X, Plus, Minus, ShoppingBag } from "lucide-react";

export default function CartDrawer() {
  const {
    cartItems,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
    cartTotal,
    appliedPromo,
    discountAmount,
    shippingConfig,
  } = useCart();

  const router = useRouter();

  // Fermer au clavier avec Escape
  useEffect(() => {
    if (!isCartOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsCartOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isCartOpen, setIsCartOpen]);

  if (!isCartOpen) return null;

  const handleGoToCart = () => {
    setIsCartOpen(false);
    router.push("/panier");
  };

  const finalTotal = Math.max(0, cartTotal - discountAmount);
  const freeShippingThreshold = shippingConfig.freeShippingThreshold;
  const isFreeShippingByPromo =
    shippingConfig.enablePromoFreeShipping &&
    appliedPromo?.discountType === "free_shipping";
  const missingForFreeShipping = isFreeShippingByPromo
    ? 0
    : Math.max(0, freeShippingThreshold - finalTotal);
  const shippingProgress = isFreeShippingByPromo
    ? 100
    : freeShippingThreshold > 0
      ? Math.min(100, (finalTotal / freeShippingThreshold) * 100)
      : 100;

  const eligibleTotal = cartItems
    .filter((item) => item.productId > 0 && !item.isLoyaltyReward)
    .reduce((acc, item) => acc + parseFloat(item.price) * item.quantity, 0);
  const pointsEarned = Math.floor(eligibleTotal / 2);

  return (
    <div
      className="fixed inset-0 z-[100000] flex justify-end font-be-vietnam pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Panier"
    >
      {/* Voile plat sans flou */}
      <div
        onClick={() => setIsCartOpen(false)}
        className="absolute inset-0 bg-[#0D0D0D]/70"
        aria-hidden="true"
      />

      {/* Panneau latéral néo-brutalisme pop : fond crème, traits noirs 2px, angles droits */}
      <div className="relative w-full sm:max-w-[440px] md:max-w-[460px] h-full bg-[#FFF8EC] border-l-2 border-[#0D0D0D] flex flex-col z-10 overflow-hidden text-[#0D0D0D]">
        {/* 1. En-tête + jauge livraison offerte */}
        <div className="shrink-0 px-5 sm:px-6 pt-5 pb-4 bg-[#FFF8EC] border-b-2 border-[#0D0D0D] space-y-3">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xl font-black uppercase tracking-[-0.02em] text-[#0D0D0D]">
              Panier
            </h2>
            <button
              type="button"
              onClick={() => setIsCartOpen(false)}
              className="w-10 h-10 border-2 border-[#0D0D0D] bg-white hover:bg-[#0D0D0D] text-[#0D0D0D] hover:text-[#FFF8EC] flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
              title="Fermer"
              aria-label="Fermer le panier"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {cartItems.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#0D0D0D] gap-2">
                {missingForFreeShipping > 0 ? (
                  <span>
                    Plus que{" "}
                    <strong className="font-black text-[#FF5500]">
                      {missingForFreeShipping.toFixed(2).replace(".", ",")} €
                    </strong>{" "}
                    pour la livraison offerte
                  </span>
                ) : (
                  <span className="font-black uppercase text-[#0D0D0D]">
                    Livraison offerte débloquée
                  </span>
                )}
                <span className="text-[11px] font-black tabular-nums text-[#0D0D0D]">
                  {Math.round(shippingProgress)}%
                </span>
              </div>
              <div
                className="w-full bg-white border-2 border-[#0D0D0D] h-3 overflow-hidden"
                role="progressbar"
                aria-valuenow={Math.round(shippingProgress)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Progression vers la livraison offerte"
              >
                <div
                  className="h-full"
                  style={{
                    width: `${Math.max(shippingProgress > 0 ? 3 : 0, shippingProgress)}%`,
                    backgroundColor:
                      missingForFreeShipping > 0 ? "#FF5500" : "#0D0D0D",
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* 2. Liste des articles ou panier vide */}
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col justify-between bg-[#FFF8EC]">
          {cartItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16 px-6">
              <div className="w-16 h-16 bg-white border-2 border-[#0D0D0D] flex items-center justify-center mb-5 text-[#0D0D0D]">
                <ShoppingBag className="w-7 h-7" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-black uppercase tracking-[-0.02em] text-[#0D0D0D] mb-2">
                Votre panier est vide
              </h3>
              <p className="text-xs sm:text-sm font-medium text-[#0D0D0D]/80 max-w-xs leading-relaxed mb-6">
                Découvrez nos créations 3D, objets tactiles et pochettes surprises d&apos;atelier faites main.
              </p>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="no-invert h-12 px-6 text-xs font-black text-[#FFF8EC] bg-[#0D0D0D] hover:bg-[#FF5500] border-2 border-[#0D0D0D] cursor-pointer tracking-[0.06em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
                style={{ color: "#FFF8EC" }}
              >
                <span style={{ color: "#FFF8EC" }}>Explorer la boutique</span>
              </button>
            </div>
          ) : (
            <div>
              <div className="px-5 sm:px-6 py-5 divide-y-2 divide-[#0D0D0D]">
                {cartItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    {/* Vignette carrée angles droits */}
                    <div className="relative w-22 h-22 sm:w-24 sm:h-24 aspect-square border-2 border-[#0D0D0D] overflow-hidden shrink-0 bg-white flex items-center justify-center text-xs font-black uppercase text-[#0D0D0D]">
                      {item.productId === -1 ? (
                        <span>DON</span>
                      ) : item.productId === -2 ? (
                        <span>CAFÉ</span>
                      ) : (item.slug === "clicker-mecanique-sur-mesure" || !item.image) &&
                        (!item.image || item.image.includes("clicker-sur-mesure-thumb.jpg")) ? (
                        <span>3D</span>
                      ) : item.image ? (
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          sizes="96px"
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

                    {/* Infos & quantité */}
                    <div className="flex-1 flex flex-col min-w-0 justify-between">
                      <div>
                        <h4 className="text-sm font-black uppercase leading-snug text-[#0D0D0D]">
                          {item.slug === "tombola" ? (
                            <Link
                              href="/tombola"
                              prefetch={false}
                              onClick={() => setIsCartOpen(false)}
                              className="hover:text-[#FF5500] transition-colors"
                            >
                              {item.name}
                            </Link>
                          ) : item.slug === "calendrier-avent" ? (
                            <Link
                              href="/calendrier-avent"
                              onClick={() => setIsCartOpen(false)}
                              className="hover:text-[#FF5500] transition-colors"
                            >
                              {item.name}
                            </Link>
                          ) : item.slug === "clicker-mecanique-sur-mesure" ? (
                            <Link
                              href={item.selectedOptions._configUrl || "/createur-cliqueur"}
                              onClick={() => setIsCartOpen(false)}
                              className="hover:text-[#FF5500] transition-colors"
                            >
                              {item.name}
                            </Link>
                          ) : item.isPack ? (
                            <Link
                              href={`/product/${item.slug}`}
                              onClick={() => setIsCartOpen(false)}
                              className="hover:text-[#FF5500] transition-colors inline-flex items-center gap-1.5 flex-wrap"
                            >
                              <span className="text-[10px] font-black uppercase px-1.5 py-0.5 border border-[#0D0D0D] bg-[#FF5500] text-[#0D0D0D]">
                                Pack
                              </span>
                              <span>{item.name}</span>
                            </Link>
                          ) : item.productId < 0 ? (
                            <span>{item.name}</span>
                          ) : (
                            <Link
                              href={
                                item.isAdult
                                  ? `/pas-devant-mamie/${item.slug}`
                                  : `/product/${item.slug}`
                              }
                              onClick={() => setIsCartOpen(false)}
                              className="hover:text-[#FF5500] transition-colors"
                            >
                              {item.name}
                            </Link>
                          )}
                        </h4>

                        {item.isPack && item.packComponents && item.packComponents.length > 0 && (
                          <div className="mt-1.5 p-2 bg-white border-2 border-[#0D0D0D] text-[11px] text-[#0D0D0D] space-y-0.5">
                            <span className="font-black block text-[10px] uppercase tracking-wider">
                              Contenu du pack :
                            </span>
                            {item.packComponents.map((c, cIdx) => (
                              <div key={cIdx} className="flex items-center gap-1.5 truncate">
                                <span className="font-black text-[#FF5500]">
                                  x{c.quantity * item.quantity}
                                </span>
                                <span className="truncate font-semibold">{c.name}</span>
                                {c.variant && (
                                  <span className="text-[#0D0D0D]/70">({c.variant})</span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {Object.keys(item.selectedOptions).length > 0 && (
                          <div className="flex flex-wrap gap-x-2.5 text-xs text-[#0D0D0D]/80 mt-1">
                            {Object.entries(item.selectedOptions)
                              .filter(([key]) => !key.startsWith("_"))
                              .map(([key, val]) => (
                                <span key={key}>
                                  {key} : <strong className="font-bold text-[#0D0D0D]">{val}</strong>
                                </span>
                              ))}
                          </div>
                        )}

                        <div className="text-sm font-black tabular-nums text-[#0D0D0D] mt-1.5">
                          {item.isLoyaltyReward || parseFloat(item.price) === 0 ? (
                            <span className="text-[11px] font-black uppercase px-2 py-0.5 bg-[#0D0D0D] text-[#FFF8EC] no-invert" style={{ color: "#FFF8EC" }}>
                              OFFERT
                            </span>
                          ) : (
                            <span>
                              {(parseFloat(item.price) * item.quantity)
                                .toFixed(2)
                                .replace(".", ",")}{" "}
                              €
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 mt-3">
                        {item.productId < 0 && !item.isPack ? (
                          <span className="text-xs font-bold uppercase text-[#0D0D0D]/75">
                            Qté : {item.quantity}
                          </span>
                        ) : (
                          <div className="inline-flex items-center border-2 border-[#0D0D0D] bg-white text-[#0D0D0D]">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              className="w-8 h-8 flex items-center justify-center hover:bg-[#0D0D0D] hover:text-[#FFF8EC] cursor-pointer transition-colors"
                              title="Réduire"
                              aria-label={`Réduire la quantité de ${item.name}`}
                            >
                              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <span className="w-8 h-8 flex items-center justify-center text-xs font-black tabular-nums border-x-2 border-[#0D0D0D]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              className="w-8 h-8 flex items-center justify-center hover:bg-[#0D0D0D] hover:text-[#FFF8EC] cursor-pointer transition-colors"
                              title="Augmenter"
                              aria-label={`Augmenter la quantité de ${item.name}`}
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="text-xs font-bold uppercase tracking-[0.04em] text-[#0D0D0D] hover:text-[#FF5500] underline underline-offset-2 cursor-pointer transition-colors"
                        >
                          Supprimer
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <CartCrossSell variant="drawer" />
            </div>
          )}
        </div>

        {/* 3. Pied fixe : total + bouton de commande orange (élément important) */}
        {cartItems.length > 0 && (
          <div className="shrink-0 px-5 sm:px-6 py-4 border-t-2 border-[#0D0D0D] bg-[#FFF8EC] space-y-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            {pointsEarned > 0 && (
              <div className="flex items-center justify-between text-xs font-semibold text-[#0D0D0D]">
                <span>
                  <strong className="font-black">+{pointsEarned} points</strong> Spoolio gagnés
                </span>
                <span className="text-[11px] font-black uppercase px-2 py-0.5 border-2 border-[#0D0D0D] bg-white">
                  +{pointsEarned} PTS
                </span>
              </div>
            )}

            {appliedPromo &&
              (discountAmount > 0 || appliedPromo.discountType === "free_shipping") && (
                <div className="flex items-center justify-between text-xs font-black bg-white border-2 border-[#0D0D0D] px-3 py-2 text-[#0D0D0D]">
                  <span>Code promo : {appliedPromo.code}</span>
                  <span className="tabular-nums">
                    {appliedPromo.discountType === "free_shipping"
                      ? "Port offert"
                      : `-${discountAmount.toFixed(2).replace(".", ",")} €`}
                  </span>
                </div>
              )}

            <button
              type="button"
              onClick={handleGoToCart}
              className="no-invert w-full h-13 px-6 bg-[#FF5500] hover:bg-[#0D0D0D] text-[#0D0D0D] hover:text-[#FFF8EC] border-2 border-[#0D0D0D] font-be-vietnam font-black uppercase text-sm tracking-[0.05em] flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
            >
              <span>
                Passer la commande — {finalTotal.toFixed(2).replace(".", ",")} €
              </span>
            </button>

            <p className="text-[11px] font-semibold text-[#0D0D0D]/75 text-center">
              Livraison et taxes calculées à l&apos;étape suivante
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
