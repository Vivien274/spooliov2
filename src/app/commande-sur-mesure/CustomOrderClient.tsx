"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import type { CustomOrderPayload } from "@/lib/customOrderToken";

export default function CustomOrderClient({
  payload,
  token,
}: {
  payload: CustomOrderPayload;
  token: string;
}) {
  const { addToCart } = useCart();
  const addedRef = useRef(false);

  useEffect(() => {
    if (addedRef.current) return;
    addedRef.current = true;

    const selectedOptions: Record<string, string> = payload.note
      ? { Précision: payload.note }
      : {};

    const customItem = {
      id: `custom-${payload.id}`,
      productId: -5000,
      name: payload.name,
      slug: payload.id,
      price: payload.price.toFixed(2),
      quantity: payload.qty || 1,
      selectedOptions,
      image: "",
      isCustomOrder: true,
      customOrderToken: token,
    };

    try {
      const existingRaw = localStorage.getItem("spoolio_cart");
      const existingItems = existingRaw ? JSON.parse(existingRaw) : [];
      const list = Array.isArray(existingItems) ? existingItems : [];
      const alreadyInCart = list.some(
        (it: any) => it.customOrderToken === token || it.id === customItem.id
      );

      if (!alreadyInCart) {
        localStorage.setItem("spoolio_cart", JSON.stringify([...list, customItem]));
        addToCart(
          {
            productId: customItem.productId,
            name: customItem.name,
            slug: customItem.slug,
            price: customItem.price,
            selectedOptions: customItem.selectedOptions,
            image: customItem.image,
            isCustomOrder: true,
            customOrderToken: token,
          },
          customItem.quantity,
          false
        );
      }
    } catch {
      addToCart(
        {
          productId: customItem.productId,
          name: customItem.name,
          slug: customItem.slug,
          price: customItem.price,
          selectedOptions: customItem.selectedOptions,
          image: customItem.image,
          isCustomOrder: true,
          customOrderToken: token,
        },
        customItem.quantity,
        false
      );
    }

    // Redirect cleanly to /panier without being cancelled by context re-renders
    window.setTimeout(() => {
      window.location.replace("/panier");
    }, 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-zinc-900 flex items-center justify-center p-6 font-sans">
      <div className="max-w-md w-full bg-white border border-[#E4E4E0] rounded-3xl p-8 text-center shadow-xs space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-200 text-2xl flex items-center justify-center mx-auto">
          ✨
        </div>
        <h1 className="text-lg font-black uppercase tracking-tight text-zinc-950">
          Préparation de votre commande sur-mesure…
        </h1>
        <div className="bg-[#FAF9F6] border border-[#E4E4E0] rounded-2xl p-4 text-left space-y-1">
          <div className="text-sm font-extrabold text-zinc-950">{payload.name}</div>
          {payload.note && (
            <div className="text-xs text-zinc-600">{payload.note}</div>
          )}
          <div className="text-xs font-mono font-bold text-[#FF5500] pt-1">
            {payload.qty > 1 ? `${payload.qty} × ` : ""}
            {payload.price.toFixed(2).replace(".", ",")} €
          </div>
        </div>
        <p className="text-xs text-zinc-500">
          Redirection vers votre panier en cours…
        </p>
        <Link
          href="/panier"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#FF5500] hover:bg-[#e64a00] text-white text-xs font-extrabold uppercase tracking-wider transition-colors"
        >
          Accéder à mon panier →
        </Link>
      </div>
    </div>
  );
}
