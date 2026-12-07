"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { Drop, isTeaserDrop } from "@/lib/drops";

interface LatestDropBannerProps {
  drop?: Drop | null;
}

export default function LatestDropBanner({ drop }: LatestDropBannerProps) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!drop) return null;

  const now = Date.now();
  const startTime = drop.startDate ? new Date(drop.startDate).getTime() : 0;
  const endTime = drop.endDate ? new Date(drop.endDate).getTime() : 0;

  const products = drop.products || [];
  const availableProducts = products.filter(
    (p) => p.status === "publish" && (p.stock ?? 0) > 0
  );
  const hasLoadedProducts = products.length > 0;
  const isSoldOut = hasLoadedProducts && availableProducts.length === 0;
  const isPastStart = startTime > 0 && now >= startTime;
  const isPastEnd = endTime > 0 && now >= endTime;

  let currentStatus: "upcoming" | "live" | "ended" = "upcoming";
  if (isPastEnd || drop.status === "ended" || isSoldOut) {
    currentStatus = "ended";
  } else if (!isTeaserDrop(drop) && (isPastStart || drop.status === "live")) {
    currentStatus = "live";
  } else {
    currentStatus = "upcoming";
  }

  const statusMeta = {
    live: {
      label: "OUVERT",
      dotColor: "#37F785",
      textColor: "#37F785",
      ctaLabel: "Découvrir le drop",
    },
    upcoming: {
      label: "DISPO PROCHAINEMENT",
      dotColor: "#FF5500",
      textColor: "#FF5500",
      ctaLabel: "Me prévenir",
    },
    ended: {
      label: "TERMINÉ",
      dotColor: "#A1A1AA",
      textColor: "#A1A1AA",
      ctaLabel: "Voir l'édition",
    },
  }[currentStatus];

  const dropImage =
    drop.bannerImage ||
    products[0]?.images?.[0]?.src ||
    "/images/clicker_gallery_2.webp";

  const dropTitle = drop.dropName || drop.title;

  const handleNotifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Adresse email invalide.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          tag: "drop",
          tags: ["drop", `drop-${drop.slug}`],
          dropSlug: drop.slug,
          dropTitle,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Une erreur est survenue.");
      }
      setSubmitted(true);
      setEmail("");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Impossible d'enregistrer ton inscription."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-labelledby="home-drop-title"
      className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 font-be-vietnam"
    >
      <div className="no-invert keep-white relative rounded-xl bg-[#0D0D0D] overflow-hidden flex items-stretch">
        {/* Tranche verticale gauche façon souche de ticket de cinéma */}
        <div
          aria-hidden="true"
          className="relative w-14 sm:w-20 lg:w-24 shrink-0 border-r-2 border-dashed border-zinc-700/90 flex flex-col items-center justify-between py-5 sm:py-7 select-none bg-[#111111]"
        >
          {/* Encoches demi-circulaires de découpe (haut & bas sur la ligne pointillée) */}
          <span className="absolute -right-[11px] -top-[10px] w-5 h-5 rounded-full bg-white z-20 pointer-events-none" />
          <span className="absolute -right-[11px] -bottom-[10px] w-5 h-5 rounded-full bg-white z-20 pointer-events-none" />

          {/* Petit code-barres minimaliste en haut de la souche */}
          <div className="flex items-stretch gap-[2px] h-5 sm:h-6 opacity-45">
            <span className="w-[2px] bg-white" />
            <span className="w-[1px] bg-white" />
            <span className="w-[3px] bg-white" />
            <span className="w-[1px] bg-white" />
            <span className="w-[2px] bg-white" />
            <span className="w-[3px] bg-white" />
            <span className="w-[1px] bg-white" />
            <span className="w-[2px] bg-white" />
          </div>

          {/* DROP 2 en grand, vertical 90° vers la gauche */}
          <span className="[writing-mode:vertical-rl] rotate-180 whitespace-nowrap font-be-vietnam font-black uppercase text-[26px] sm:text-[42px] lg:text-[52px] leading-none tracking-[0.05em] text-white">
            {drop.dropNumber || "DROP"}
          </span>

          {/* Numéro d'édition discret en bas de la souche */}
          <span className="font-mono text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-500">
            ED.
          </span>
        </div>

        {/* Contenu principal : Infos + Image */}
        <div className="flex-1 min-w-0 grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Gauche : Infos Drop + action selon l'état réel */}
          <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-8 order-2 lg:order-1">
            <div className="space-y-5">
              {/* Étiquette d'état monospace */}
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="sr-only">{drop.dropNumber || "DROP"}</span>
                <span
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] px-2.5 py-1 rounded bg-white/5 border border-white/10"
                  style={{ color: statusMeta.textColor }}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: statusMeta.dotColor }}
                  />
                  <span>{statusMeta.label}</span>
                </span>
              </div>

            {/* Titre Be Vietnam Pro Bold */}
            <h2
              id="home-drop-title"
              className="font-be-vietnam font-black uppercase text-white text-3xl sm:text-5xl lg:text-[54px] leading-[0.98] tracking-[-0.03em]"
            >
              {dropTitle}
            </h2>

            {/* Description courte */}
            {(drop.tagline || drop.description) && (
              <p className="font-be-vietnam font-normal text-sm sm:text-base text-zinc-300 leading-relaxed max-w-lg">
                {drop.tagline || drop.description}
              </p>
            )}
          </div>

          {/* Action selon l'état réel du drop */}
          {currentStatus === "upcoming" ? (
            <div className="space-y-3">
              <p className="font-be-vietnam font-semibold text-sm text-white">
                Dispo prochainement, inscris-toi pour être prévenu.
              </p>

              {submitted ? (
                <div className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 border border-white/15 text-[#37F785] text-sm font-semibold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>C&apos;est noté ! Tu seras prévenu dès l&apos;ouverture.</span>
                </div>
              ) : (
                <form onSubmit={handleNotifySubmit} className="flex flex-col gap-2 max-w-md">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ton@email.fr"
                      aria-label="Adresse email pour être prévenu de la sortie du drop"
                      className="flex-1 h-11 px-3.5 rounded-xl bg-white/10 border border-white/15 focus:border-[#FF5500] text-sm text-white placeholder:text-zinc-400 focus:outline-none transition-colors"
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="h-11 px-5 rounded-xl bg-[#FF5500] hover:bg-[#e64b00] disabled:bg-zinc-700 text-white font-be-vietnam font-bold text-sm tracking-tight transition-colors inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <span>Me prévenir</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </>
                      )}
                    </button>
                  </div>
                  {error && <p className="text-xs text-rose-400 font-medium">{error}</p>}
                </form>
              )}
            </div>
          ) : (
            <div>
              <Link
                href={`/drops/${drop.slug}`}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#FF5500] hover:bg-[#e64b00] text-white font-be-vietnam font-bold text-sm tracking-tight transition-colors duration-200"
              >
                <span>{statusMeta.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>

        {/* Droite : Une grande image produit */}
        <div className="lg:col-span-6 relative min-h-[260px] sm:min-h-[360px] lg:min-h-[440px] bg-zinc-900 order-1 lg:order-2 overflow-hidden">
          <Image
            src={dropImage}
            alt={dropTitle}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover object-center"
          />
        </div>
        </div>
      </div>
    </section>
  );
}
