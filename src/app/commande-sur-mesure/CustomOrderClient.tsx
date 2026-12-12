"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import type { CustomOrderPayload } from "@/lib/customOrderToken";

export default function CustomOrderClient({
  payload,
  token,
}: {
  payload: CustomOrderPayload;
  token: string;
}) {
  const router = useRouter();
  const { addToCart } = useCart();
  const addedRef = useRef(false);

  useEffect(() => {
    if (addedRef.current) return;
    addedRef.current = true;

    try {
      const existingRaw = localStorage.getItem("spoolio_cart");
      const existingItems = existingRaw ? JSON.parse(existingRaw) : [];
      const alreadyInCart =
        Array.isArray(existingItems) &&
        existingItems.some((it: any) => it.customOrderToken === token);

      if (!alreadyInCart) {
        addToCart(
          {
            productId: -5000,
            name: payload.name,
            slug: payload.id,
            price: payload.price.toFixed(2),
            selectedOptions: payload.note ? { "Précision": payload.note } : {},
            image: "",
            isCustomOrder: true,
            customOrderToken: token,
          },
          payload.qty || 1,
          false
        );
      }
    } catch {
      addToCart(
        {
          productId: -5000,
          name: payload.name,
          slug: payload.id,
          price: payload.price.toFixed(2),
          selectedOptions: payload.note ? { "Précision": payload.note } : {},
          image: "",
          isCustomOrder: true,
          customOrderToken: token,
        },
        payload.qty || 1,
        false
      );
    }

    const timer = setTimeout(() => {
      router.replace("/panier");
    }, 350);

    return () => clearTimeout(timer);
  }, [addToCart, payload, token, router]);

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
      </div>
    </div>
  );
}
