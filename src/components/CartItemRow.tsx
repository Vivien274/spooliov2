"use client";

import Image from "next/image";
import Link from "next/link";
import { Plus, Minus, Trash2 } from "lucide-react";
import type { CartItem } from "@/context/CartContext";
import {
  getShortProductName,
  formatPackLine,
  formatDisplayOptions,
} from "@/lib/cartItemDisplay";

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

export interface CartItemRowProps {
  item: CartItem;
  onUpdateQuantity: (id: string, quantity: number) => void;
  onRemove: (id: string) => void;
  onNavigate?: () => void;
}

export default function CartItemRow({
  item,
  onUpdateQuantity,
  onRemove,
  onNavigate,
}: CartItemRowProps) {
  const shortName = getShortProductName(item.name);
  const optionsLine = item.isPack
    ? formatPackLine(item, shortName)
    : formatDisplayOptions(item);
  const href = getItemHref(item);
  const isFree = item.isLoyaltyReward || parseFloat(item.price) === 0;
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
    <li className="flex items-start gap-3.5 py-3">
      {/* Image 72 px, sans contour */}
      <div className="relative w-[72px] h-[72px] shrink-0 overflow-hidden bg-white flex items-center justify-center text-[11px] font-black uppercase text-[#0D0D0D]">
        {item.productId === -1 ? (
          <span>Don</span>
        ) : item.productId === -2 ? (
          <span>Café</span>
        ) : (item.slug === "clicker-mecanique-sur-mesure" || !item.image) &&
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
                onClick={onNavigate}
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

        {/* Ligne 2 : options sans intitulé séparées par point médian (masque Version standard, 1 ligne pour pack) */}
        {optionsLine && (
          <p className="text-xs font-medium text-[#0D0D0D]/70 leading-tight mt-0.5 truncate">
            {optionsLine}
          </p>
        )}

        {/* Ligne 3 : quantité compacte + icône corbeille (zones tactiles 44px) */}
        <div className="flex items-center justify-between mt-1 -ml-2 -mb-1.5">
          {item.productId < 0 && !item.isPack && !item.isCustomOrder ? (
            <span className="text-xs font-semibold text-[#0D0D0D]/70 pl-2 py-2">
              Qté {item.quantity}
            </span>
          ) : (
            <div className="inline-flex items-center text-[#0D0D0D]">
              <button
                type="button"
                onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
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
                onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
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
            onClick={() => onRemove(item.id)}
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
}
