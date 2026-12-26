"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart, CartItem } from "@/context/CartContext";
import CartCrossSell from "@/components/CartCrossSell";
import { X, Plus, Minus, Trash2, ShoppingBag } from "lucide-react";

/**
 * Retourne le nom court d'un article : texte avant "—", "–" ou "•" (casse normale).
 * Pour les packs, conserve l'intitulé court (ex: "Pack de 6 porte-clés").
 */
function getShortProductName(name: string): string {
  const cleaned = (name || "").trim();
  const splitIdx = cleaned.search(/\s*[—–•]\s*/);
  if (splitIdx > 0) {
    const before = cleaned.slice(0, splitIdx).trim();
    if (before.length > 0 && before.toLowerCase() !== "pack") {
      return before;
    }
  }
  return cleaned;
}

/**
 * Résumé en une seule ligne pour un pack (sans étiquette ni cadre).
 * Évite toute répétition si le nom court indique déjà "Pack de N ...".
 */
function formatPackLine(item: CartItem, shortName: string): string {
  if (!item.isPack || !item.packComponents || item.packComponents.length === 0) {
    return "";
  }
  if (/^pack\s+de\s+\d+/i.test(shortName)) {
    return "";
  }
  const totalCount = item.packComponents.reduce(
    (sum, c) => sum + (c.quantity || 1),
    0
  );
  if (totalCount <= 0) return "";
  const allKeychains = item.packComponents.every((c) =>
    /porte-cl[ée]/i.test(c.name || "")
  );
  if (allKeychains) {
    return `Pack de ${totalCount} porte-clé${totalCount > 1 ? "s" : ""}`;
  }
  return `Pack de ${totalCount} objet${totalCount > 1 ? "s" : ""}`;
}

/**
 * Formate les options affichées en ligne 2 : sans intitulé, séparées par " · ".
 * Masque "Version standard" à l'affichage sans modifier les options enregistrées.
 */
function formatDisplayOptions(item: CartItem): string {
  const entries = Object.entries(item.selectedOptions || {}).filter(
    ([key, val]) => !key.startsWith("_") && Boolean(val && String(val).trim())
  );
  if (entries.length === 0) return "";

  const values: string[] = [];
  for (const [, rawVal] of entries) {
    const val = String(rawVal).trim();
    if (/version\s+standard/i.test(val)) {
      continue;
    }
    if (/^version\s+[ée]tanche/i.test(val)) {
      values.push("Étanche");
    } else {
      values.push(val);
    }
  }

  return values.join(" · ");
}

function getItemHref(item: CartItem): string | null {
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

  // Calcul fidélité conservé à l'identique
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

      {/* Panneau latéral allégé : fond crème, traits 2px en-tête/bas, 1px entre articles */}
      <div className="relative w-full sm:max-w-[420px] md:max-w-[440px] h-full bg-[#FFF8EC] border-l-2 border-[#0D0D0D] flex flex-col z-10 overflow-hidden text-[#0D0D0D]">
        {/* 1. En-tête (trait 2px) + Livraison conditionnelle */}
        <div className="shrink-0 px-5 pt-4 pb-3.5 bg-[#FFF8EC] border-b-2 border-[#0D0D0D] space-y-2.5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-black uppercase tracking-[-0.02em] text-[#0D0D0D]">
              Panier
            </h2>
            <button
              type="button"
              onClick={() => setIsCartOpen(false)}
              className="w-11 h-11 border-2 border-[#0D0D0D] bg-white hover:bg-[#0D0D0D] text-[#0D0D0D] hover:text-[#FFF8EC] flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
              title="Fermer"
              aria-label="Fermer le panier"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {cartItems.length > 0 &&
            (missingForFreeShipping > 0 ? (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#0D0D0D]">
                  Plus que{" "}
                  <strong className="font-black text-[#FF5500]">
                    {missingForFreeShipping.toFixed(2).replace(".", ",")} €
                  </strong>{" "}
                  pour la livraison offerte
                </p>
                <div
                  className="w-full bg-white border border-[#0D0D0D] h-2 overflow-hidden"
                  role="progressbar"
                  aria-valuenow={Math.round(shippingProgress)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Progression vers la livraison offerte"
                >
                  <div
                    className="h-full bg-[#FF5500]"
                    style={{
                      width: `${Math.max(shippingProgress > 0 ? 3 : 0, shippingProgress)}%`,
                    }}
                  />
                </div>
              </div>
            ) : (
              <p className="text-xs font-extrabold text-[#0D0D0D]">
                Livraison offerte
              </p>
            ))}
        </div>

        {/* 2. Liste des articles (séparés par un trait fin 1px) ou panier vide */}
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col justify-between bg-[#FFF8EC]">
          {cartItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-14 px-6">
              <div className="w-14 h-14 bg-white border-2 border-[#0D0D0D] flex items-center justify-center mb-4 text-[#0D0D0D]">
                <ShoppingBag className="w-6 h-6" aria-hidden="true" />
              </div>
              <h3 className="text-base font-black uppercase tracking-[-0.02em] text-[#0D0D0D] mb-1.5">
                Votre panier est vide
              </h3>
              <p className="text-xs font-medium text-[#0D0D0D]/80 max-w-xs leading-relaxed mb-6">
                Découvrez nos créations 3D, objets tactiles et pochettes surprises d&apos;atelier faites main.
              </p>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="no-invert h-11 px-6 text-xs font-black text-[#FFF8EC] bg-[#0D0D0D] hover:bg-[#FF5500] border-2 border-[#0D0D0D] cursor-pointer tracking-[0.05em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
                style={{ color: "#FFF8EC" }}
              >
                <span style={{ color: "#FFF8EC" }}>Explorer la boutique</span>
              </button>
            </div>
          ) : (
            <div>
              <ul className="px-5 divide-y divide-[#0D0D0D]/20">
                {cartItems.map((item) => {
                  const shortName = getShortProductName(item.name);
                  const optionsLine = item.isPack
                    ? formatPackLine(item, shortName)
                    : formatDisplayOptions(item);
                  const href = getItemHref(item);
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
                      className="flex items-start gap-3.5 py-3"
                    >
                      {/* Image 72 px, sans contour */}
                      <div className="relative w-[72px] h-[72px] shrink-0 overflow-hidden bg-white flex items-center justify-center text-[11px] font-black uppercase text-[#0D0D0D]">
                        {item.productId === -1 ? (
                          <span>Don</span>
                        ) : item.productId === -2 ? (
                          <span>Café</span>
                        ) : (item.slug === "clicker-mecanique-sur-mesure" ||
                            !item.image) &&
                          (!item.image ||
                            item.image.includes("clicker-sur-mesure-thumb.jpg")) ? (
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

                      {/* 2 ou 3 lignes compactes (~100px de haut) */}
                      <div className="flex-1 min-w-0 flex flex-col">
                        {/* Ligne 1 : nom court à gauche, prix à droite */}
                        <div className="flex items-baseline justify-between gap-2">
                          <h4 className="text-sm font-extrabold text-[#0D0D0D] leading-snug truncate">
                            {href ? (
                              <Link
                                href={href}
                                prefetch={item.slug === "tombola" ? false : undefined}
                                onClick={() => setIsCartOpen(false)}
                                className="hover:text-[#FF5500] transition-colors"
                              >
                                {nameNode}
                              </Link>
                            ) : (
                              <span>{nameNode}</span>
                            )}
                          </h4>

                          <span className="text-sm font-extrabold tabular-nums text-[#0D0D0D] shrink-0">
                            {isFree ? "Offert" : `${lineTotal} €`}
                          </span>
                        </div>

                        {/* Ligne 2 : options sans intitulé séparées par point médian (masque Version standard, masquée pour pack) */}
                        {optionsLine && (
                          <p className="text-xs font-medium text-[#0D0D0D]/70 leading-tight mt-0.5 truncate">
                            {optionsLine}
                          </p>
                        )}

                        {/* Ligne 3 : quantité compacte + icône corbeille (zones tactiles 44px) */}
                        <div className="flex items-center justify-between mt-1 -ml-2 -mb-1.5">
                          {item.productId < 0 && !item.isPack ? (
                            <span className="text-xs font-semibold text-[#0D0D0D]/70 pl-2 py-2">
                              Qté {item.quantity}
                            </span>
                          ) : (
                            <div className="inline-flex items-center text-[#0D0D0D]">
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.id, item.quantity - 1)
                                }
                                aria-label={`Diminuer la quantité de ${item.name}`}
                                className="w-11 h-11 flex items-center justify-center text-[#0D0D0D] hover:text-[#FF5500] cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[#0D0D0D]"
                              >
                                <span className="w-7 h-7 border border-[#0D0D0D] bg-white flex items-center justify-center">
                                  <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                                </span>
                              </button>
                              <span className="min-w-[20px] text-center text-xs font-extrabold tabular-nums text-[#0D0D0D]">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(item.id, item.quantity + 1)
                                }
                                aria-label={`Augmenter la quantité de ${item.name}`}
                                className="w-11 h-11 flex items-center justify-center text-[#0D0D0D] hover:text-[#FF5500] cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[#0D0D0D]"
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
                            className="w-11 h-11 -mr-2 flex items-center justify-center text-[#0D0D0D]/70 hover:text-[#FF5500] cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[#0D0D0D]"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {/* 1 seule suggestion, masquée à partir de 3 articles différents */}
              {cartItems.length < 3 && <CartCrossSell variant="drawer" />}
            </div>
          )}
        </div>

        {/* 3. Bas fixe (trait 2px) : total, bouton orange, puis +X points + livraison si non offerte */}
        {cartItems.length > 0 && (
          <div className="shrink-0 px-5 py-4 border-t-2 border-[#0D0D0D] bg-[#FFF8EC] space-y-2.5 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            {appliedPromo &&
              (discountAmount > 0 ||
                appliedPromo.discountType === "free_shipping") && (
                <div className="flex items-center justify-between text-xs font-bold text-[#0D0D0D]">
                  <span>Code {appliedPromo.code}</span>
                  <span className="tabular-nums text-[#FF5500]">
                    {appliedPromo.discountType === "free_shipping"
                      ? "Livraison offerte"
                      : `-${discountAmount.toFixed(2).replace(".", ",")} €`}
                  </span>
                </div>
              )}

            <div className="flex items-baseline justify-between">
              <span className="text-sm font-black uppercase tracking-[0.04em] text-[#0D0D0D]">
                Total
              </span>
              <span className="text-xl font-black tabular-nums text-[#0D0D0D]">
                {finalTotal.toFixed(2).replace(".", ",")} €
              </span>
            </div>

            <button
              type="button"
              onClick={handleGoToCart}
              className="w-full h-12 px-5 bg-[#FF5500] hover:bg-[#0D0D0D] text-[#0D0D0D] hover:text-[#FFF8EC] border-2 border-[#0D0D0D] font-be-vietnam font-black uppercase text-sm tracking-[0.05em] flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
            >
              Passer la commande
            </button>

            <div className="flex flex-col items-center gap-0.5 text-[11px] font-semibold text-[#0D0D0D]/75 text-center">
              {pointsEarned > 0 && (
                <span>
                  +{pointsEarned} point{pointsEarned > 1 ? "s" : ""}
                </span>
              )}
              {missingForFreeShipping > 0 && (
                <span>Livraison calculée à l&apos;étape suivante</span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
