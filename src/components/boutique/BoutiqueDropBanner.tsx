"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { Drop, isTeaserDrop } from "@/lib/drops";

interface BoutiqueDropBannerProps {
  drop?: Drop | null;
}

export default function BoutiqueDropBanner({ drop }: BoutiqueDropBannerProps) {
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    if (!drop) return;

    const checkLiveState = () => {
      if (isTeaserDrop(drop)) {
        setIsLive(false);
        return;
      }
      if (drop.status === "live") {
        setIsLive(true);
        return;
      }
      if (drop.status === "ended") {
        setIsLive(false);
        return;
      }
      if (drop.startDate) {
        const now = Date.now();
        const start = new Date(drop.startDate).getTime();
        setIsLive(now >= start);
      }
    };

    checkLiveState();
    const timer = setInterval(checkLiveState, 1000);
    return () => clearInterval(timer);
  }, [drop]);

  if (!drop || drop.status === "ended") {
    return null;
  }

  const formattedDate = (() => {
    try {
      const d = new Date(drop.startDate);
      const str = new Intl.DateTimeFormat("fr-FR", {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }).format(d);
      return str.toUpperCase();
    } catch {
      return drop.startDate;
    }
  })();

  const cleanDescription = drop.description
    ? drop.description.split("\n\n")[0]
    : drop.quote || drop.tagline;

  const dropNumberLabel = drop.dropNumber || "DROP 01";
  const dropNameLabel = drop.dropName || drop.title;
  const imageSrc = drop.bannerImage || "/images/marcel_octopus.jpg";
  const isTeaser = isTeaserDrop(drop);

  return (
    <section className="mb-8 font-be-vietnam select-none" aria-label="Encart Spoolio Drop">
      <div className="no-invert bg-[#0D0D0D] border-2 border-[#0D0D0D] text-[#FFF8EC] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Colonne gauche : contenu */}
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-5 order-2 lg:order-1">
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center px-2.5 py-1 bg-[#FF5500] text-[#0D0D0D] text-[11px] font-black uppercase tracking-[0.06em]">
                {isLive ? "DROP EN COURS" : "DROP ANNONCÉ"}
              </span>

              <span className="text-xs font-black text-[#FFF8EC]/75 uppercase tracking-[0.08em]">
                {dropNumberLabel} · SÉRIE ATELIER
              </span>
            </div>

            <div>
              <h2
                className="text-2xl sm:text-3xl lg:text-4xl font-black uppercase tracking-[-0.025em] text-[#FFF8EC] leading-[0.95]"
                style={{ color: "#FFF8EC" }}
              >
                {dropNameLabel}
              </h2>
              {drop.tagline && (
                <p className="text-xs sm:text-sm font-black text-[#FFD23F] mt-1.5 uppercase tracking-[0.04em]">
                  {drop.tagline}
                </p>
              )}
            </div>

            <p className="text-sm text-[#FFF8EC]/85 leading-relaxed line-clamp-2 max-w-xl font-medium">
              {cleanDescription}
            </p>
          </div>

          <div className="pt-4 border-t-2 border-[#FFF8EC]/20 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-[#FFF8EC]/85">
              {drop.editionSize && (
                <span className="uppercase">{drop.editionSize} pièces uniques</span>
              )}
              <span>55,00 €</span>
              {isTeaser ? (
                <span className="inline-flex items-center gap-1.5 text-[#FFD23F] uppercase">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  Date à venir
                </span>
              ) : !isLive && drop.startDate ? (
                <span className="inline-flex items-center gap-1.5 text-[#FFD23F] uppercase">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {formattedDate}
                </span>
              ) : null}
            </div>

            <Link
              href={isTeaser ? "/drops" : `/drops/${drop.slug}`}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-6 bg-[#FF5500] hover:bg-[#FFD23F] text-[#0D0D0D] border-2 border-[#FF5500] hover:border-[#FFD23F] text-xs font-black uppercase tracking-[0.06em] transition-colors cursor-pointer"
              style={{ color: "#0D0D0D" }}
            >
              <span>
                {isTeaser
                  ? "Voir le programme des drops"
                  : isLive
                    ? "Accéder au drop"
                    : "Voir le teaser"}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Colonne droite : visuel */}
        <div className="lg:col-span-5 relative min-h-[220px] sm:min-h-[260px] lg:min-h-full overflow-hidden bg-[#0D0D0D] order-1 lg:order-2 border-b-2 lg:border-b-0 lg:border-l-2 border-[#FFF8EC]/20">
          <Image
            src={imageSrc}
            alt={drop.title}
            fill
            sizes="(max-width: 1024px) 100vw, 40vw"
            className={`object-cover object-center ${
              isTeaser ? "filter blur-md scale-105" : ""
            }`}
          />

          {isTeaser && (
            <div className="absolute inset-0 bg-[#0D0D0D]/55 flex flex-col items-center justify-center p-4 text-center z-10 pointer-events-none">
              <span className="text-xs font-black text-[#0D0D0D] uppercase tracking-[0.08em] bg-[#FFD23F] px-3 py-1.5 border-2 border-[#0D0D0D]">
                Projet secret en préparation
              </span>
            </div>
          )}

          <div className="absolute bottom-3 right-3 text-[10px] font-black text-[#FFF8EC] bg-[#0D0D0D] px-2.5 py-1 border border-[#FFF8EC]/35 uppercase z-20">
            Comines · Édition limitée
          </div>
        </div>
      </div>
    </section>
  );
}
