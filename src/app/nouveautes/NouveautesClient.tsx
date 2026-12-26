"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard, { Product } from "@/components/ProductCard";
import { MANUFACTURING_LEAD_TIME_LABEL } from "@/lib/deliveryEstimate";
import DropCountdown from "@/components/drops/DropCountdown";
import DropAlertForm from "@/components/drops/DropAlertForm";
import { Drop, isTeaserDrop } from "@/lib/drops";
import { ArrowRight, Clock, Lock, Package } from "lucide-react";

interface NouveautesClientProps {
  drops: Drop[];
  products: Product[];
}

type CategoryFilter = "all" | "fidgets" | "art-toys" | "deco" | "tabletop";

export default function NouveautesClient({ drops, products }: NouveautesClientProps) {
  useEffect(() => {
    document.title = "Nouveautés & Dernières Créations 3D | Spoolio";
  }, []);

  const [activeCategory, setActiveCategory] = useState<CategoryFilter>("all");
  const [sortBy, setSortBy] = useState<"recent" | "price-asc" | "price-desc">("recent");
  const [visibleCount, setVisibleCount] = useState<number>(24);

  const featuredDrop = useMemo(() => {
    return (
      drops.find((d) => d.status === "live") ||
      drops.find((d) => d.status === "upcoming") ||
      drops.find((d) => isTeaserDrop(d)) ||
      drops[0] ||
      null
    );
  }, [drops]);

  const filteredProducts = useMemo(() => {
    let list = products.filter(
      (p) => (p.status === "publish" || !p.status) && p.status !== "draft"
    );

    if (activeCategory === "fidgets") {
      list = list.filter((p) => {
        const catMatch = p.categories?.some((c) =>
          /fidget|clic|tactile|anti-stress|clicker|switch|sensoriel/i.test(c.name || "")
        );
        const nameMatch =
          /fidget|clicker|clic|switch|touche|clavier|trône|engrenage|sensoriel|iris/i.test(
            p.name || ""
          );
        const tagMatch = p.tags?.some((t) =>
          /fidget|clic|tactile|anti-stress|sensoriel/i.test(t)
        );
        return catMatch || nameMatch || tagMatch;
      });
    } else if (activeCategory === "art-toys") {
      list = list.filter((p) => {
        const catMatch = p.categories?.some((c) =>
          /art-toy|art toy|figurine|miniature|collection|curiosité|personnage/i.test(
            c.name || ""
          )
        );
        const nameMatch =
          /figurine|dragon|chat|pieuvre|robot|crâne|fantôme|marcel|skateur|dummy|axolotl/i.test(
            p.name || ""
          );
        return catMatch || nameMatch;
      });
    } else if (activeCategory === "deco") {
      list = list.filter((p) => {
        const catMatch = p.categories?.some((c) =>
          /décoration|decoration|déco|deco|bureau|maison|support|vase/i.test(c.name || "")
        );
        const nameMatch = /support|vase|pot|porte|lampe|rangement|organis|cube/i.test(
          p.name || ""
        );
        return catMatch || nameMatch;
      });
    } else if (activeCategory === "tabletop") {
      list = list.filter((p) => {
        const catMatch = p.categories?.some((c) =>
          /jeu|tabletop|dés|boardgame|plateau|accessoire/i.test(c.name || "")
        );
        const nameMatch = /dés|tour|pion|jeton|rangement|cartes|deck/i.test(p.name || "");
        return catMatch || nameMatch;
      });
    }

    if (sortBy === "recent") {
      list = [...list].sort((a, b) => {
        const timeA = a.date_created ? new Date(a.date_created).getTime() : 0;
        const timeB = b.date_created ? new Date(b.date_created).getTime() : 0;
        return timeB - timeA;
      });
    } else if (sortBy === "price-asc") {
      list = [...list].sort(
        (a, b) => parseFloat(a.price || "0") - parseFloat(b.price || "0")
      );
    } else if (sortBy === "price-desc") {
      list = [...list].sort(
        (a, b) => parseFloat(b.price || "0") - parseFloat(a.price || "0")
      );
    }

    return list;
  }, [products, activeCategory, sortBy]);

  const displayedList = filteredProducts.slice(0, visibleCount);
  const hasMore = visibleCount < filteredProducts.length;

  return (
    <div className="relative min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col items-center selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      <Header variant="home-light" />

      {/* Bandeau orange en haut de page */}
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
            <span className="text-[#0D0D0D]">Nouveautés</span>
          </nav>

          <h1 className="font-be-vietnam font-black uppercase text-3xl sm:text-5xl lg:text-6xl leading-[0.95] tracking-[-0.03em] text-[#0D0D0D]">
            Les nouveautés.
          </h1>
          <p className="mt-3 text-sm sm:text-base font-bold text-[#0D0D0D] max-w-2xl">
            Explore les dernières créations 3D conçues et imprimées dans notre atelier à Comines : fidgets sensoriels, figurines, objets déco et séries exclusives.
          </p>
        </div>
      </section>

      <main className="w-full max-w-[1440px] px-5 sm:px-8 lg:px-12 pt-10 pb-20 relative z-10 flex flex-col">
        {/* Drop en vedette — style néo-brutaliste pop */}
        {featuredDrop &&
          (() => {
            const isTeaser = isTeaserDrop(featuredDrop);

            return (
              <section className="w-full mb-14 sm:mb-16" aria-label="Drop en vedette">
                <div className="bg-white border-2 border-[#0D0D0D] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
                  {/* Visuel gauche */}
                  <div className="lg:col-span-5 relative w-full h-[260px] sm:h-[340px] lg:h-auto lg:min-h-[420px] bg-[#0D0D0D] overflow-hidden border-b-2 lg:border-b-0 lg:border-r-2 border-[#0D0D0D]">
                    <Image
                      src={featuredDrop.bannerImage || "/images/marcel_octopus.jpg"}
                      alt={featuredDrop.title}
                      fill
                      priority
                      className={`object-cover object-center ${
                        isTeaser ? "filter blur-md scale-105" : ""
                      }`}
                      sizes="(max-width: 1024px) 100vw, 42vw"
                    />

                    {isTeaser && (
                      <div className="absolute inset-0 bg-[#0D0D0D]/50 flex flex-col items-center justify-center p-6 text-center z-10 pointer-events-none gap-2">
                        <span className="text-xs font-black text-[#0D0D0D] uppercase tracking-[0.08em] bg-[#FFD23F] px-3.5 py-1.5 border-2 border-[#0D0D0D]">
                          Projet secret d&apos;atelier
                        </span>
                        <p className="text-xs font-bold text-[#FFF8EC] bg-[#0D0D0D] px-3 py-1">
                          Création en cours de fabrication à Comines
                        </p>
                      </div>
                    )}

                    {/* Badges en haut à gauche */}
                    <div className="absolute top-4 left-4 flex flex-col gap-2 z-20">
                      <span className="inline-block px-3 py-1 bg-[#FFD23F] border-2 border-[#0D0D0D] text-[#0D0D0D] text-xs font-black uppercase tracking-[0.06em] self-start">
                        {isTeaser
                          ? "À venir"
                          : featuredDrop.status === "live"
                            ? "Drop en cours"
                            : "Prochain drop"}
                      </span>

                      {featuredDrop.badge && (
                        <span
                          className="no-invert inline-block px-3 py-1 bg-[#0D0D0D] text-[#FFF8EC] border-2 border-[#0D0D0D] text-[11px] font-black uppercase tracking-[0.06em] self-start"
                          style={{ color: "#FFF8EC" }}
                        >
                          {featuredDrop.badge}
                        </span>
                      )}
                    </div>

                    {featuredDrop.editionSize && (
                      <div className="absolute bottom-4 left-4 z-20">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border-2 border-[#0D0D0D] text-[#0D0D0D] text-xs font-black uppercase">
                          <Package className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Série limitée · {featuredDrop.editionSize} pièces</span>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Contenu droite */}
                  <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2.5">
                          {featuredDrop.dropNumber && (
                            <span
                              className="no-invert px-2.5 py-1 bg-[#0D0D0D] text-[#FFF8EC] text-xs font-black uppercase tracking-[0.06em]"
                              style={{ color: "#FFF8EC" }}
                            >
                              {featuredDrop.dropNumber}
                            </span>
                          )}
                          <span className="text-xs font-black text-[#0D0D0D]/70 uppercase tracking-[0.08em]">
                            Atelier Spoolio · Comines
                          </span>
                        </div>

                        {!isTeaser && featuredDrop.startDate && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D0D0D]/75 uppercase">
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {new Date(featuredDrop.startDate).toLocaleDateString("fr-FR", {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                              })}
                            </span>
                          </span>
                        )}
                      </div>

                      <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black uppercase text-[#0D0D0D] tracking-[-0.025em] leading-[0.95]">
                        {featuredDrop.title}
                      </h2>

                      {featuredDrop.tagline && (
                        <p className="text-base sm:text-lg font-bold text-[#0D0D0D] border-l-4 border-[#FF5500] pl-3.5 py-0.5">
                          &laquo;&nbsp;{featuredDrop.tagline}&nbsp;&raquo;
                        </p>
                      )}

                      <p className="text-sm sm:text-base font-medium text-[#0D0D0D]/80 leading-relaxed line-clamp-3">
                        {featuredDrop.description.split("\n\n")[0]}
                      </p>
                    </div>

                    <div className="space-y-4 pt-4 border-t-2 border-[#0D0D0D]">
                      {isTeaser ? (
                        <DropAlertForm
                          dropSlug={featuredDrop.slug}
                          dropTitle={featuredDrop.title}
                        />
                      ) : featuredDrop.status !== "ended" && featuredDrop.startDate ? (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-[#FFF8EC] border-2 border-[#0D0D0D]">
                          <div>
                            <p className="text-[11px] font-black uppercase tracking-[0.06em] text-[#0D0D0D]">
                              {featuredDrop.status === "live"
                                ? "Clôture de la vente dans"
                                : "Ouverture officielle dans"}
                            </p>
                            <p className="text-xs font-semibold text-[#0D0D0D]/75">
                              {featuredDrop.status === "live"
                                ? "Pièces numérotées en direct"
                                : "Prépare ta commande"}
                            </p>
                          </div>

                          <div className="shrink-0">
                            <DropCountdown
                              targetDate={
                                featuredDrop.status === "live" && featuredDrop.endDate
                                  ? featuredDrop.endDate
                                  : featuredDrop.startDate
                              }
                              compact={false}
                            />
                          </div>
                        </div>
                      ) : null}

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        {isTeaser ? (
                          <span className="flex-1 inline-flex items-center justify-center gap-2 h-12 px-6 bg-[#FFF8EC] text-[#0D0D0D] border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.06em] select-none">
                            <Lock className="w-4 h-4" aria-hidden="true" />
                            <span>Date de sortie non dévoilée</span>
                          </span>
                        ) : (
                          <Link
                            href={`/drops/${featuredDrop.slug}`}
                            className="no-invert flex-1 inline-flex items-center justify-center gap-2 h-12 px-6 bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] border-2 border-[#0D0D0D] text-xs sm:text-sm font-black uppercase tracking-[0.06em] transition-colors"
                            style={{ color: "#FFF8EC" }}
                          >
                            <span style={{ color: "#FFF8EC" }}>
                              {featuredDrop.status === "live"
                                ? "Accéder à la vente"
                                : "Découvrir la collection"}
                            </span>
                            <ArrowRight className="w-4 h-4" style={{ color: "#FFF8EC" }} aria-hidden="true" />
                          </Link>
                        )}

                        <Link
                          href="/drops"
                          className="inline-flex items-center justify-center h-12 px-6 border-2 border-[#0D0D0D] bg-white hover:bg-[#FFD23F] text-[#0D0D0D] text-xs font-black uppercase tracking-[0.06em] transition-colors shrink-0"
                        >
                          <span>Tous les drops</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            );
          })()}

        {/* Barre de filtres et tri */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-5 border-b-2 border-[#0D0D0D]">
          <div>
            <h2 className="text-xl sm:text-2xl font-black uppercase text-[#0D0D0D] tracking-[-0.02em]">
              Objets récemment ajoutés
            </h2>
            <p className="text-xs font-bold text-[#0D0D0D]/75 mt-0.5">
              {filteredProducts.length} création{filteredProducts.length > 1 ? "s" : ""} disponible{filteredProducts.length > 1 ? "s" : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full">
              {[
                { id: "all", label: "Tous" },
                { id: "fidgets", label: "Fidgets" },
                { id: "art-toys", label: "Art Toys" },
                { id: "deco", label: "Déco" },
                { id: "tabletop", label: "Tabletop" },
              ].map((f) => {
                const isActive = activeCategory === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setActiveCategory(f.id as CategoryFilter);
                      setVisibleCount(24);
                    }}
                    className={`h-12 px-3.5 border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.04em] transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? "no-invert bg-[#0D0D0D] text-[#FFF8EC]"
                        : "bg-white text-[#0D0D0D] hover:bg-[#FFD23F]"
                    }`}
                    style={isActive ? { color: "#FFF8EC" } : undefined}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              aria-label="Trier les nouveautés"
              className="nb-field h-12 min-h-[48px] px-3.5 border-2 border-[#0D0D0D] bg-white text-base font-bold text-[#0D0D0D] cursor-pointer"
            >
              <option value="recent">Plus récents d&apos;abord</option>
              <option value="price-asc">Prix : croissant</option>
              <option value="price-desc">Prix : décroissant</option>
            </select>
          </div>
        </div>

        {/* Grille de produits */}
        {displayedList.length === 0 ? (
          <div className="py-16 text-center bg-white border-2 border-[#0D0D0D] p-8 space-y-4 max-w-lg mx-auto">
            <h3 className="text-lg font-black uppercase text-[#0D0D0D]">
              Aucun objet trouvé dans cette catégorie
            </h3>
            <p className="text-sm font-medium text-[#0D0D0D]/80">
              Sélectionne un autre filtre pour découvrir toutes nos nouveautés.
            </p>
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              className="no-invert h-12 px-6 bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.06em] transition-colors cursor-pointer"
              style={{ color: "#FFF8EC" }}
            >
              Afficher tout le catalogue
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {displayedList.map((product, idx) => (
              <ProductCard
                key={product.id || product.slug}
                product={product}
                priority={idx < 4}
              />
            ))}
          </div>
        )}

        {/* Charger plus */}
        {hasMore && (
          <div className="text-center mt-12">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 24)}
              className="no-invert inline-flex items-center gap-2 h-12 px-7 bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] border-2 border-[#0D0D0D] text-xs sm:text-sm font-black uppercase tracking-[0.06em] transition-colors cursor-pointer"
              style={{ color: "#FFF8EC" }}
            >
              <span style={{ color: "#FFF8EC" }}>
                Voir plus de nouveautés ({filteredProducts.length - visibleCount} restantes)
              </span>
              <ArrowRight className="w-4 h-4" style={{ color: "#FFF8EC" }} aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Engagements atelier */}
        <section className="mt-16 pt-10 border-t-2 border-[#0D0D0D]">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="p-6 bg-white border-2 border-[#0D0D0D] space-y-1.5">
              <span className="text-xs font-black text-[#FF5500] uppercase">01</span>
              <h4 className="text-sm font-black uppercase text-[#0D0D0D]">Créations originales</h4>
              <p className="text-xs font-medium text-[#0D0D0D]/80 leading-relaxed">
                Dessiné et prototypé dans notre atelier à Comines (59).
              </p>
            </div>

            <div className="p-6 bg-white border-2 border-[#0D0D0D] space-y-1.5">
              <span className="text-xs font-black text-[#FF5500] uppercase">02</span>
              <h4 className="text-sm font-black uppercase text-[#0D0D0D]">PLA biosourcé</h4>
              <p className="text-xs font-medium text-[#0D0D0D]/80 leading-relaxed">
                Impression 3D en petites séries, finition soignée à la main.
              </p>
            </div>

            <div className="p-6 bg-white border-2 border-[#0D0D0D] space-y-1.5">
              <span className="text-xs font-black text-[#FF5500] uppercase">03</span>
              <h4 className="text-sm font-black uppercase text-[#0D0D0D]">Expédition soignée</h4>
              <p className="text-xs font-medium text-[#0D0D0D]/80 leading-relaxed">
                {MANUFACTURING_LEAD_TIME_LABEL}, en point relais ou à domicile avec suivi.
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
