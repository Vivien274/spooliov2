"use client";

import { useEffect } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import DropCountdown from "@/components/drops/DropCountdown";
import { MANUFACTURING_LEAD_TIME_LABEL } from "@/lib/deliveryEstimate";
import DropAlertForm from "@/components/drops/DropAlertForm";
import { Drop, isTeaserDrop } from "@/lib/drops";
import { Calendar, ArrowRight, Clock, Lock } from "lucide-react";

interface DropsHubClientProps {
  drops: Drop[];
}

function isHexDark(hex?: string): boolean {
  if (!hex || !/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex.trim())) {
    return false;
  }
  const clean = hex.trim().slice(1);
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance < 0.42;
}

export default function DropsHubClient({ drops }: DropsHubClientProps) {
  useEffect(() => {
    document.title = "Drops | Spoolio";
  }, []);

  const featuredDrop =
    drops.find((d) => d.status === "live") ||
    drops.find((d) => d.status === "upcoming") ||
    drops.find((d) => isTeaserDrop(d)) ||
    drops[0];

  const featuredProducts = featuredDrop?.products || [];
  const isFeaturedDropReadyInStock =
    featuredDrop?.status === "live" &&
    featuredProducts.length > 0 &&
    featuredProducts.every((p) => typeof p.stock === "number" && p.stock > 0);

  const otherDrops = drops.filter((d) => d.id !== featuredDrop?.id);
  const teaserDrops = otherDrops.filter((d) => isTeaserDrop(d));
  const pastDrops = otherDrops.filter((d) => !isTeaserDrop(d));

  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col justify-between selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      <Header variant="home-light" />

      {/* Un seul bandeau de couleur en haut de page */}
      <section className="w-full bg-[#FF5500] border-b-2 border-[#0D0D0D] pt-24 sm:pt-28 pb-8 sm:pb-10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <nav
            aria-label="Fil d'Ariane"
            className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D]/75 mb-4 select-none"
          >
            <Link href="/" className="hover:text-[#0D0D0D] transition-colors">
              Accueil
            </Link>
            <span>/</span>
            <span className="text-[#0D0D0D]">Drops</span>
          </nav>

          <h1 className="font-be-vietnam font-black uppercase text-4xl sm:text-5xl lg:text-6xl leading-[0.95] tracking-[-0.03em] text-[#0D0D0D]">
            Les drops exclusifs
          </h1>
          <p className="mt-3 text-sm sm:text-base font-bold text-[#0D0D0D] max-w-2xl leading-relaxed">
            Séries limitées, pièces d&apos;atelier numérotées et créations éphémères. Chaque drop est produit en quantité restreinte et ne sera jamais réédité à l&apos;identique.
          </p>
        </div>
      </section>

      <main className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-10 pb-20 flex-1 space-y-16">
        {/* Drop mis en avant */}
        {featuredDrop &&
          (() => {
            const isTeaser = isTeaserDrop(featuredDrop);
            const rawBg = featuredDrop.themeColor || featuredDrop.theme?.bgColor || "#FFFFFF";
            const useFlatHex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(rawBg.trim());
            const cardBg = useFlatHex ? rawBg.trim() : "#FFFFFF";
            const darkCard = isHexDark(cardBg);
            const textColor = darkCard ? "#FFF8EC" : "#0D0D0D";
            const subColor = darkCard ? "rgba(255,248,236,0.82)" : "rgba(13,13,13,0.8)";

            return (
              <section aria-label="Drop à la une">
                <div
                  className={`border-2 border-[#0D0D0D] overflow-hidden grid grid-cols-1 lg:grid-cols-12 ${
                    darkCard ? "no-invert" : ""
                  }`}
                  style={{ backgroundColor: cardBg, color: textColor }}
                >
                  {/* Contenu gauche */}
                  <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6 order-2 lg:order-1">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {featuredDrop.dropNumber && (
                          <span
                            className="no-invert inline-block px-3 py-1 bg-[#0D0D0D] text-[#FFF8EC] text-xs font-black uppercase tracking-[0.08em]"
                            style={{ color: "#FFF8EC" }}
                          >
                            {featuredDrop.dropNumber}
                          </span>
                        )}
                        {featuredDrop.badge && (
                          <span className="inline-block px-3 py-1 bg-[#FFD23F] text-[#0D0D0D] border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.06em]">
                            {featuredDrop.badge}
                          </span>
                        )}
                      </div>

                      <h2
                        className="font-be-vietnam font-black uppercase text-3xl sm:text-4xl lg:text-5xl leading-[0.95] tracking-[-0.03em]"
                        style={{ color: textColor }}
                      >
                        {featuredDrop.dropName || featuredDrop.title}
                      </h2>

                      {featuredDrop.tagline && (
                        <p
                          className="text-sm sm:text-base font-semibold leading-relaxed max-w-xl"
                          style={{ color: subColor }}
                        >
                          {featuredDrop.tagline}
                        </p>
                      )}
                    </div>

                    {isTeaser ? (
                      <DropAlertForm
                        dropSlug={featuredDrop.slug}
                        dropTitle={featuredDrop.title}
                        variant="light"
                      />
                    ) : featuredDrop.status === "upcoming" ? (
                      <div className="p-4 sm:p-5 bg-[#FFF8EC] border-2 border-[#0D0D0D] text-[#0D0D0D] space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black uppercase tracking-[0.05em]">
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="w-4 h-4" aria-hidden="true" />
                            Lancement officiel :
                          </span>
                          <span className="font-mono">
                            {new Date(featuredDrop.startDate).toLocaleDateString("fr-FR", {
                              day: "numeric",
                              month: "long",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <DropCountdown targetDate={featuredDrop.startDate} />
                      </div>
                    ) : null}

                    <div className="pt-2 flex flex-wrap items-center gap-4">
                      {isTeaser ? (
                        <span className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-[#0D0D0D] border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.06em]">
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Date non dévoilée</span>
                        </span>
                      ) : (
                        <Link
                          href={`/drops/${featuredDrop.slug}`}
                          className="no-invert inline-flex items-center justify-center gap-2 h-12 px-7 bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] border-2 border-[#0D0D0D] text-xs sm:text-sm font-black uppercase tracking-[0.06em] transition-colors"
                          style={{ color: "#FFF8EC" }}
                        >
                          <span style={{ color: "#FFF8EC" }}>
                            Découvrir les produits du drop
                          </span>
                          <ArrowRight className="w-4 h-4" style={{ color: "#FFF8EC" }} aria-hidden="true" />
                        </Link>
                      )}

                      <span className="text-xs font-bold uppercase tracking-[0.04em]" style={{ color: subColor }}>
                        {isTeaser
                          ? "Projet en fabrication à l'atelier"
                          : `${featuredDrop.productIds.length} création${featuredDrop.productIds.length > 1 ? "s" : ""} exclusive${featuredDrop.productIds.length > 1 ? "s" : ""}`}
                      </span>
                    </div>
                  </div>

                  {/* Visuel droite */}
                  <div className="lg:col-span-5 relative w-full h-[240px] sm:h-[300px] lg:h-auto lg:min-h-[420px] bg-[#0D0D0D] overflow-hidden order-1 lg:order-2 border-b-2 lg:border-b-0 lg:border-l-2 border-[#0D0D0D]">
                    {featuredDrop.bannerVideo && !isTeaser ? (
                      <video
                        src={featuredDrop.bannerVideo}
                        poster={featuredDrop.bannerImage}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <img
                        src={featuredDrop.bannerImage}
                        alt={featuredDrop.title}
                        className={`w-full h-full object-cover ${
                          isTeaser ? "filter blur-md scale-105" : ""
                        }`}
                      />
                    )}

                    {isTeaser && (
                      <div className="absolute inset-0 bg-[#0D0D0D]/50 flex flex-col items-center justify-center p-6 text-center z-10 pointer-events-none gap-2">
                        <span className="text-xs font-black text-[#0D0D0D] uppercase tracking-[0.08em] bg-[#FFD23F] px-3.5 py-1.5 border-2 border-[#0D0D0D]">
                          Projet en cours de fabrication
                        </span>
                        <p className="text-xs font-bold text-[#FFF8EC] bg-[#0D0D0D] px-3 py-1">
                          Pièces exclusives révélées prochainement
                        </p>
                      </div>
                    )}

                    <div className="absolute top-4 right-4 z-20">
                      {isTeaser ? (
                        <span className="inline-block px-3 py-1 bg-[#FFD23F] text-[#0D0D0D] border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.06em]">
                          À venir
                        </span>
                      ) : featuredDrop.status === "live" ? (
                        <span className="inline-block px-3 py-1 bg-[#FF5500] text-[#0D0D0D] border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.06em]">
                          En direct
                        </span>
                      ) : featuredDrop.status === "upcoming" ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#7CC6FF] text-[#0D0D0D] border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.06em]">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          Prochain drop
                        </span>
                      ) : (
                        <span
                          className="no-invert inline-block px-3 py-1 bg-[#0D0D0D] text-[#FFF8EC] border-2 border-[#FFF8EC] text-xs font-black uppercase tracking-[0.06em]"
                          style={{ color: "#FFF8EC" }}
                        >
                          Épuisé
                        </span>
                      )}
                    </div>

                    {featuredDrop.editionSize && (
                      <div
                        className="no-invert absolute bottom-4 right-4 text-xs font-black text-[#FFF8EC] bg-[#0D0D0D] px-3 py-1 border-2 border-[#FFF8EC]/40 z-20 uppercase"
                        style={{ color: "#FFF8EC" }}
                      >
                        Tirage limité : {featuredDrop.editionSize} exemplaires
                      </div>
                    )}
                  </div>
                </div>
              </section>
            );
          })()}

        {/* Projets à venir (Teasers) */}
        {teaserDrops.length > 0 && (
          <section className="space-y-6">
            <div className="pb-4 border-b-2 border-[#0D0D0D] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <span className="inline-block px-2.5 py-1 bg-[#FFD23F] border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.06em] mb-2">
                  En préparation
                </span>
                <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-[-0.025em] text-[#0D0D0D]">
                  Projets à venir ({teaserDrops.length})
                </h2>
                <p className="text-sm font-medium text-[#0D0D0D]/80 mt-1">
                  Aperçus des prochaines séries de l&apos;atelier. Les créations et dates seront révélées prochainement.
                </p>
              </div>
              <span className="text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D]/70 hidden sm:inline">
                Séries non dévoilées
              </span>
            </div>

            <div className="flex flex-col gap-6">
              {teaserDrops.map((drop) => (
                <div
                  key={drop.id}
                  className="bg-white border-2 border-[#0D0D0D] overflow-hidden grid grid-cols-1 lg:grid-cols-12"
                >
                  <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5 order-2 lg:order-1">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {drop.dropNumber && (
                          <span
                            className="no-invert px-2.5 py-0.5 bg-[#0D0D0D] text-[#FFF8EC] text-xs font-black uppercase tracking-[0.06em]"
                            style={{ color: "#FFF8EC" }}
                          >
                            {drop.dropNumber}
                          </span>
                        )}
                        {drop.badge && (
                          <span className="px-2.5 py-0.5 bg-[#FFD23F] text-[#0D0D0D] border-2 border-[#0D0D0D] text-xs font-black uppercase">
                            {drop.badge}
                          </span>
                        )}
                      </div>

                      <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-[-0.02em] text-[#0D0D0D] leading-tight">
                        {drop.dropName || drop.title}
                      </h3>

                      <p className="text-sm font-medium text-[#0D0D0D]/80 leading-relaxed line-clamp-2">
                        {drop.tagline || drop.description}
                      </p>
                    </div>

                    <DropAlertForm dropSlug={drop.slug} dropTitle={drop.title} />

                    <div className="pt-4 border-t-2 border-[#0D0D0D] flex flex-wrap items-center justify-between gap-3 text-xs font-black uppercase">
                      <div className="flex flex-wrap items-center gap-3 text-[#0D0D0D]/80">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          Lancement : À venir
                        </span>
                        {drop.editionSize && (
                          <span>· Tirage limité : {drop.editionSize} pcs</span>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FFF8EC] border-2 border-[#0D0D0D] text-[#0D0D0D]">
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>À venir</span>
                      </span>
                    </div>
                  </div>

                  <div className="lg:col-span-5 relative w-full h-[220px] sm:h-[260px] lg:h-auto lg:min-h-[280px] bg-[#0D0D0D] overflow-hidden order-1 lg:order-2 border-b-2 lg:border-b-0 lg:border-l-2 border-[#0D0D0D]">
                    <img
                      src={drop.bannerImage}
                      alt={drop.title}
                      className="w-full h-full object-cover filter blur-md scale-105"
                    />
                    <div className="absolute inset-0 bg-[#0D0D0D]/50 flex flex-col items-center justify-center p-4 text-center z-10 pointer-events-none">
                      <span className="text-xs font-black text-[#0D0D0D] uppercase tracking-[0.08em] bg-[#FFD23F] px-3 py-1.5 border-2 border-[#0D0D0D]">
                        Projet en préparation
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Archives des drops passés */}
        {pastDrops.length > 0 && (
          <section className="space-y-6">
            <div className="pb-4 border-b-2 border-[#0D0D0D] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <span className="inline-block px-2.5 py-1 bg-[#7CC6FF] border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.06em] mb-2">
                  Collections antérieures
                </span>
                <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-[-0.025em] text-[#0D0D0D]">
                  Archives des drops passés ({pastDrops.length})
                </h2>
                <p className="text-sm font-medium text-[#0D0D0D]/80 mt-1">
                  Tirages d&apos;atelier limités et collections écoulées. Clique sur une archive pour explorer ses créations.
                </p>
              </div>
              <span className="text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D]/70 hidden sm:inline">
                Liste chronologique
              </span>
            </div>

            <div className="flex flex-col gap-6">
              {pastDrops.map((drop) => (
                <Link
                  key={drop.id}
                  href={`/drops/${drop.slug}`}
                  className="group bg-white hover:bg-[#FFD23F] border-2 border-[#0D0D0D] transition-colors overflow-hidden grid grid-cols-1 lg:grid-cols-12 cursor-pointer"
                >
                  <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5 order-2 lg:order-1">
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {drop.dropNumber && (
                          <span
                            className="no-invert px-2.5 py-0.5 bg-[#0D0D0D] text-[#FFF8EC] text-xs font-black uppercase tracking-[0.06em]"
                            style={{ color: "#FFF8EC" }}
                          >
                            {drop.dropNumber}
                          </span>
                        )}
                        <span className="px-2.5 py-0.5 bg-[#FFF8EC] text-[#0D0D0D] border-2 border-[#0D0D0D] text-xs font-black uppercase">
                          Édition archivée
                        </span>
                      </div>

                      <h3 className="text-2xl sm:text-3xl font-black uppercase tracking-[-0.02em] text-[#0D0D0D] leading-tight">
                        {drop.dropName || drop.title}
                      </h3>

                      <p className="text-sm font-medium text-[#0D0D0D]/80 leading-relaxed line-clamp-2">
                        {drop.tagline || drop.description}
                      </p>
                    </div>

                    <div className="pt-4 border-t-2 border-[#0D0D0D] flex flex-wrap items-center justify-between gap-4 text-xs font-black uppercase">
                      <div className="flex flex-wrap items-center gap-3 text-[#0D0D0D]/80">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                          {new Date(drop.startDate).toLocaleDateString("fr-FR", {
                            month: "long",
                            year: "numeric",
                          })}
                        </span>
                        {drop.editionSize && (
                          <span>· {drop.editionSize} exemplaires</span>
                        )}
                        <span>
                          · {drop.productIds.length} article
                          {drop.productIds.length > 1 ? "s" : ""}
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1.5 text-[#0D0D0D]">
                        <span>Voir les produits</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </span>
                    </div>
                  </div>

                  <div className="lg:col-span-5 relative w-full h-[220px] sm:h-[260px] lg:h-auto lg:min-h-[280px] bg-[#0D0D0D] overflow-hidden order-1 lg:order-2 border-b-2 lg:border-b-0 lg:border-l-2 border-[#0D0D0D]">
                    {drop.bannerVideo ? (
                      <video
                        src={drop.bannerVideo}
                        poster={drop.bannerImage}
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <img
                        src={drop.bannerImage}
                        alt={drop.title}
                        className="w-full h-full object-cover"
                      />
                    )}

                    {drop.editionSize && (
                      <div
                        className="no-invert absolute bottom-4 right-4 text-xs font-black text-[#FFF8EC] bg-[#0D0D0D] px-3 py-1 border-2 border-[#FFF8EC]/40 uppercase"
                        style={{ color: "#FFF8EC" }}
                      >
                        Tirage atelier : {drop.editionSize} pcs
                      </div>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Engagements drops */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-8 border-t-2 border-[#0D0D0D]">
          <div className="p-6 bg-white border-2 border-[#0D0D0D] space-y-1.5">
            <span className="text-xs font-black text-[#FF5500] uppercase">01</span>
            <h3 className="text-sm font-black text-[#0D0D0D] uppercase tracking-[0.04em]">
              Quantités limitées
            </h3>
            <p className="text-xs font-medium text-[#0D0D0D]/80 leading-relaxed">
              Chaque drop est fabriqué en une seule salve. Pas de surproduction.
            </p>
          </div>

          <div className="p-6 bg-white border-2 border-[#0D0D0D] space-y-1.5">
            <span className="text-xs font-black text-[#FF5500] uppercase">02</span>
            <h3 className="text-sm font-black text-[#0D0D0D] uppercase tracking-[0.04em]">
              Atelier de Comines
            </h3>
            <p className="text-xs font-medium text-[#0D0D0D]/80 leading-relaxed">
              Imprimé en 3D, assemblé et inspecté à la main dans le Nord.
            </p>
          </div>

          <div className="p-6 bg-white border-2 border-[#0D0D0D] space-y-1.5">
            <span className="text-xs font-black text-[#FF5500] uppercase">03</span>
            <h3 className="text-sm font-black text-[#0D0D0D] uppercase tracking-[0.04em]">
              {isFeaturedDropReadyInStock
                ? "Expédition express"
                : "Fabrication atelier"}
            </h3>
            <p className="text-xs font-medium text-[#0D0D0D]/80 leading-relaxed">
              {isFeaturedDropReadyInStock
                ? "Les créations du drop sont prêtes en stock et expédiées sous 24-48h."
                : `${MANUFACTURING_LEAD_TIME_LABEL}.`}
            </p>
          </div>
        </section>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
