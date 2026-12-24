"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { Check, Plus } from "lucide-react";

export interface CrossSellItem {
  id: number;
  name: string;
  price: string;
  slug: string;
  image: string;
  badge: string;
}

export const REAL_SPOOLIO_CROSS_SELL: CrossSellItem[] = [
  {
    id: 11035,
    name: "Fidget bague rotative",
    price: "3.00",
    slug: "fidget-bague-rotative",
    image: "/images/imported/Spoolio-fidget-bague-rotative-5-scaled.webp",
    badge: "Bague Anti-Stress",
  },
  {
    id: 11074,
    name: 'Fidget "Twist"',
    price: "3.00",
    slug: "fidget-twist",
    image: "/images/imported/Spoolio-fidget-twist-2-scaled.webp",
    badge: "Sensoriel & Focus",
  },
  {
    id: 10092,
    name: "Les mini potes",
    price: "2.00",
    slug: "bonhomme-bureau",
    image: "/images/imported/Spoolio_SecretSanta-bonhommes-9-scaled.webp",
    badge: "Figurine 3D",
  },
];

interface CartCrossSellProps {
  variant?: "drawer" | "page";
}

export default function CartCrossSell({ variant = "drawer" }: CartCrossSellProps) {
  const { cartItems, addToCart } = useCart();
  const [justAddedId, setJustAddedId] = useState<number | null>(null);

  const handleAdd = (item: CrossSellItem) => {
    addToCart(
      {
        productId: item.id,
        name: item.name,
        slug: item.slug,
        price: item.price,
        selectedOptions: {},
        image: item.image,
      },
      1,
      false
    );

    setJustAddedId(item.id);
    setTimeout(() => setJustAddedId(null), 1500);
  };

  return (
    <div
      className={`w-full space-y-3.5 font-be-vietnam ${
        variant === "drawer"
          ? "bg-white px-5 sm:px-6 py-5 border-t-2 border-[#0D0D0D]"
          : ""
      }`}
    >
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-black tracking-[0.08em] uppercase text-[#0D0D0D]">
          Vous aimerez aussi
        </h3>
      </div>

      <div className="divide-y-2 divide-[#0D0D0D]/15">
        {REAL_SPOOLIO_CROSS_SELL.map((item) => {
          const isAlreadyInCart = cartItems.some(
            (ci) => ci.productId === item.id || ci.slug === item.slug
          );
          const wasJustAdded = justAddedId === item.id;
          const isDone = isAlreadyInCart || wasJustAdded;

          return (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <Link
                  href={`/product/${item.slug}`}
                  className="relative w-12 h-12 aspect-square border-2 border-[#0D0D0D] bg-white overflow-hidden shrink-0 block"
                >
                  <Image
                    src={item.image}
                    alt={item.name}
                    fill
                    sizes="48px"
                    className="object-cover no-invert"
                  />
                </Link>

                <div className="flex flex-col min-w-0">
                  <Link
                    href={`/product/${item.slug}`}
                    className="text-xs sm:text-sm font-black uppercase text-[#0D0D0D] hover:text-[#FF5500] transition-colors truncate leading-tight"
                  >
                    {item.name}
                  </Link>
                  <span className="text-xs text-[#0D0D0D] font-bold tabular-nums mt-0.5">
                    {parseFloat(item.price).toFixed(2).replace(".", ",")} €
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleAdd(item)}
                aria-label={`Ajouter ${item.name} au panier`}
                className={`no-invert h-9 px-3 border-2 border-[#0D0D0D] text-[11px] font-black uppercase tracking-[0.04em] inline-flex items-center justify-center gap-1 shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D] ${
                  isDone
                    ? "bg-[#FFF8EC] text-[#0D0D0D]"
                    : "bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC]"
                }`}
                style={isDone ? undefined : { color: "#FFF8EC" }}
              >
                {isDone ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ajouté</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span style={{ color: "#FFF8EC" }}>Ajouter</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
