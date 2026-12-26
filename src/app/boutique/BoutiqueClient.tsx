"use client";

import { Suspense, useEffect, useState, useMemo, useRef } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard, { Product } from "@/components/ProductCard";
import CustomSelect, { CustomSelectOption } from "@/components/CustomSelect";
import BoutiqueEditorialHero from "@/components/boutique/BoutiqueEditorialHero";
import BoutiqueReassuranceBar from "@/components/boutique/BoutiqueReassuranceBar";
import BoutiqueUniverses, { BOUTIQUE_UNIVERSES } from "@/components/boutique/BoutiqueUniverses";
import BoutiqueEditorialSelection, { EditorialTabType } from "@/components/boutique/BoutiqueEditorialSelection";
import BoutiqueDropBanner from "@/components/boutique/BoutiqueDropBanner";
import { Drop } from "@/lib/drops";

import {
  LayoutGrid,
  Zap,
  Gamepad2,
  Dices,
  PawPrint,
  Box,
  Gift,
  Gem,
  Palette,
  Tag,
  Wrench,
  Sparkles,
  TrendingUp,
  TrendingDown,
  SortAsc,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from "lucide-react";

const PRODUCTS_PER_PAGE = 12;

function getCategoryLucideIcon(catName: string, className = "w-3.5 h-3.5") {
  const cat = catName.toLowerCase().trim();

  if (cat === "all" || cat.includes("toutes")) {
    return <LayoutGrid className={className} />;
  }
  if (cat.includes("cadeau") || cat.includes("pochette") || cat.includes("surprise") || cat.includes("gift")) {
    return <Gift className={className} />;
  }
  if (cat.includes("fidget") || cat.includes("stress") || cat.includes("cliqueur") || cat.includes("clicker") || cat.includes("sensori")) {
    return <Zap className={className} />;
  }
  if (cat.includes("jeu") || cat.includes("société") || cat.includes("societe") || cat.includes("dice") || cat.includes("cartes")) {
    return <Dices className={className} />;
  }
  if (cat.includes("geek") || cat.includes("gaming") || cat.includes("console") || cat.includes("switch")) {
    return <Gamepad2 className={className} />;
  }
  if (cat.includes("animau") || cat.includes("figurine") || cat.includes("chien") || cat.includes("chat") || cat.includes("creature")) {
    return <PawPrint className={className} />;
  }
  if (cat.includes("boite") || cat.includes("boîte") || cat.includes("sac") || cat.includes("emballage") || cat.includes("packaging")) {
    return <Box className={className} />;
  }
  if (cat.includes("bijou") || cat.includes("bague") || cat.includes("collier")) {
    return <Gem className={className} />;
  }
  if (cat.includes("déco") || cat.includes("deco") || cat.includes("maison") || cat.includes("bureau")) {
    return <Palette className={className} />;
  }
  if (cat.includes("accessoire") || cat.includes("outil") || cat.includes("support")) {
    return <Wrench className={className} />;
  }

  return <Tag className={className} />;
}

function BoutiqueClientContent({
  initialProducts = [],
  initialCategory,
  initialQuery,
  featuredDrop,
}: {
  initialProducts?: Product[];
  initialCategory?: string;
  initialQuery?: string;
  featuredDrop?: Drop | null;
}) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [loading, setLoading] = useState<boolean>(initialProducts.length === 0);
  const [error, setError] = useState<string | null>(null);

  const searchParams = useSearchParams();
  const urlCategory = searchParams.get("category") ?? initialCategory ?? "all";
  const urlQuery = searchParams.get("q") ?? initialQuery ?? "";

  // Filter & Sort & Infinite Scroll states
  const [searchQuery, setSearchQuery] = useState<string>(urlQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>(urlCategory);

  useEffect(() => {
    setSelectedCategory(urlCategory);
    setSearchQuery(urlQuery);
  }, [urlCategory, urlQuery]);
  const [selectedUniverse, setSelectedUniverse] = useState<string | null>(null);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [onlyOnSale, setOnlyOnSale] = useState<boolean>(false);
  const [sortOption, setSortOption] = useState<string>("newest");
  const [visibleCount, setVisibleCount] = useState<number>(PRODUCTS_PER_PAGE);
  const [shippingThreshold, setShippingThreshold] = useState<number>(60);

  useEffect(() => {
    fetch("/api/shipping-config")
      .then((r) => r.json())
      .then((d) => {
        if (d?.config?.freeShippingThreshold) {
          setShippingThreshold(d.config.freeShippingThreshold);
        }
      })
      .catch(() => {});
  }, []);

  // Pills horizontal scroll ref & helper
  const pillsRef = useRef<HTMLDivElement>(null);
  const scrollPills = (direction: "left" | "right") => {
    if (pillsRef.current) {
      const amount = direction === "left" ? -240 : 240;
      pillsRef.current.scrollBy({ left: amount, behavior: "smooth" });
    }
  };

  // Smooth scroll helpers
  const scrollToCatalogue = () => {
    const el = document.getElementById("catalogue-explorer");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const scrollToUniverses = () => {
    const el = document.getElementById("nos-univers");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleSelectUniverse = (univId: string | null) => {
    setSelectedUniverse(univId);
    if (univId) {
      setSelectedCategory("all");
      setTimeout(() => {
        const el = document.getElementById("catalogue-explorer");
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 80);
    }
  };

  const handleApplySelection = (tab: EditorialTabType) => {
    if (tab === "under10") {
      setMaxPrice(10);
      setSortOption("price-asc");
    } else if (tab === "nouveautes") {
      setMaxPrice(null);
      setSortOption("newest");
    } else {
      setMaxPrice(null);
    }
    setTimeout(() => {
      const el = document.getElementById("catalogue-explorer");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }, 80);
  };

  // Sync with browser URL params on client mount if available
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const cat = params.get("category");
      const q = params.get("q");
      const univ = params.get("universe");
      if (cat) setSelectedCategory(cat);
      if (q) setSearchQuery(q);
      if (univ) setSelectedUniverse(univ);
    }
  }, []);

  // Fetch all products from MySQL database if not provided from SSR
  useEffect(() => {
    if (products.length > 0) return;

    async function fetchProducts() {
      try {
        const res = await fetch("/api/products");
        if (!res.ok) {
          throw new Error("Impossible de récupérer les produits");
        }
        const data = await res.json();
        setProducts(data);
      } catch (err: any) {
        setError(err.message || "Une erreur est survenue lors du chargement des produits");
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, [products.length]);

  const decodeHtml = (str: string) => {
    if (!str) return "";
    return str
      .replace(/&#039;/g, "'")
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&nbsp;/g, " ");
  };

  // Dynamically extract categories list with product counts from products loaded
  const categorySelectOptions = useMemo<CustomSelectOption[]>(() => {
    const counts: Record<string, number> = {};
    products.forEach((p) => {
      if (p.categories) {
        p.categories.forEach((c) => {
          if (c.name) {
            const decoded = decodeHtml(c.name);
            counts[decoded] = (counts[decoded] || 0) + 1;
          }
        });
      }
    });

    const sortedCats = Object.keys(counts).sort((a, b) => a.localeCompare(b, "fr"));

    return [
      { value: "all", label: "Toutes les catégories", count: products.length, icon: getCategoryLucideIcon("all") },
      ...sortedCats.map((cat) => ({
        value: cat,
        label: cat,
        count: counts[cat],
        icon: getCategoryLucideIcon(cat),
      })),
    ];
  }, [products]);

  const sortSelectOptions: CustomSelectOption[] = [
    { value: "newest", label: "Trier par : Nouveautés", icon: <Sparkles className="w-4 h-4 text-amber-400" /> },
    { value: "price-asc", label: "Prix : croissant", icon: <TrendingUp className="w-4 h-4 text-emerald-400" /> },
    { value: "price-desc", label: "Prix : décroissant", icon: <TrendingDown className="w-4 h-4 text-rose-400" /> },
    { value: "name-asc", label: "Nom : A-Z", icon: <SortAsc className="w-4 h-4 text-indigo-400" /> },
  ];

  // Reset scroll limit when filter or sorting changes
  useEffect(() => {
    setVisibleCount(PRODUCTS_PER_PAGE);
  }, [searchQuery, selectedCategory, selectedUniverse, maxPrice, onlyOnSale, sortOption]);

  // Apply filters and sorting (published products only)
  const processedProducts = useMemo(() => {
    let result = products.filter(
      (p) => (p.status === "publish" || !p.status) && p.status !== "draft"
    );

    // 1. Search Query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.short_description && p.short_description.toLowerCase().includes(q)) ||
          (p.description && p.description.toLowerCase().includes(q))
      );
    }

    // 2. Universe filter (applied when selectedUniverse is set and category is 'all')
    if (selectedUniverse) {
      const univ = BOUTIQUE_UNIVERSES.find((u) => u.id === selectedUniverse);
      if (univ) {
        result = result.filter((p) => {
          const catMatch = p.categories?.some((c) => {
            const catLower = decodeHtml(c.name).toLowerCase();
            return univ.categoryKeywords.some((kw) => catLower.includes(kw));
          });
          const nameLower = p.name.toLowerCase();
          const nameMatch = univ.categoryKeywords.some((kw) => nameLower.includes(kw));
          return catMatch || nameMatch;
        });
      }
    }

    // 3. Category filter
    if (selectedCategory !== "all") {
      result = result.filter((p) =>
        p.categories?.some((c) => decodeHtml(c.name) === decodeHtml(selectedCategory))
      );
    }

    // 4. Max Price filter
    if (maxPrice !== null) {
      result = result.filter((p) => {
        const val = parseFloat(p.price);
        return !isNaN(val) && val > 0 && val <= maxPrice;
      });
    }

    // 5. Promo filter
    if (onlyOnSale) {
      result = result.filter((p) => p.on_sale);
    }

    // 6. Sorting
    result.sort((a, b) => {
      if (sortOption === "newest") {
        const timeA = a.date_created ? new Date(a.date_created).getTime() : 0;
        const timeB = b.date_created ? new Date(b.date_created).getTime() : 0;
        return timeB - timeA; // most recent first
      }
      if (sortOption === "price-asc") {
        return parseFloat(a.price) - parseFloat(b.price);
      }
      if (sortOption === "price-desc") {
        return parseFloat(b.price) - parseFloat(a.price);
      }
      if (sortOption === "name-asc") {
        return a.name.localeCompare(b.name);
      }
      return 0;
    });

    return result;
  }, [products, searchQuery, selectedCategory, selectedUniverse, maxPrice, onlyOnSale, sortOption]);

  // Slicing for infinite scroll
  const displayedProducts = useMemo(() => {
    return processedProducts.slice(0, visibleCount);
  }, [processedProducts, visibleCount]);

  // IntersectionObserver effect for seamless, lag-free infinite scrolling
  useEffect(() => {
    const trigger = document.getElementById("infinite-scroll-trigger");
    if (!trigger) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && visibleCount < processedProducts.length) {
          setVisibleCount((prev) => Math.min(prev + PRODUCTS_PER_PAGE, processedProducts.length));
        }
      },
      { threshold: 0.1, rootMargin: "250px" }
    );

    observer.observe(trigger);
    return () => observer.disconnect();
  }, [visibleCount, processedProducts.length]);

  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col justify-between selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      <Header variant="home-light" />

      {/* Un seul bandeau de couleur en haut de page */}
      <section className="w-full bg-[#FFD23F] border-b-2 border-[#0D0D0D] pt-24 sm:pt-28 pb-8 sm:pb-10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <nav
            aria-label="Fil d'Ariane"
            className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D]/75 mb-4 select-none"
          >
            <Link href="/" className="hover:text-[#0D0D0D] transition-colors">
              Accueil
            </Link>
            <span>/</span>
            <span className="text-[#0D0D0D]">Boutique</span>
          </nav>

          <h1 className="font-be-vietnam font-black uppercase text-3xl sm:text-5xl lg:text-6xl leading-[0.95] tracking-[-0.03em] text-[#0D0D0D] max-w-4xl">
            Des objets singuliers.
          </h1>
          <p className="mt-3 text-sm sm:text-base font-bold text-[#0D0D0D]">
            À manipuler, exposer ou collectionner.
          </p>
        </div>
      </section>

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-12 pt-8 pb-16">
        {/* 2. The 4 Visual Universes (Compact single row) */}
        <BoutiqueUniverses
          selectedUniverse={selectedUniverse}
          onSelectUniverse={handleSelectUniverse}
        />

        {/* ENCART ÉDITORIAL DROPS SPOOLIO (Entre univers et catalogue) */}
        <BoutiqueDropBanner drop={featuredDrop} />

        {/* 3. Main Catalogue Explorer Section */}
        <section
          id="catalogue-explorer"
          className="scroll-mt-24 pt-4"
          aria-labelledby="catalogue-heading"
        >
          {/* Catalogue Title & Status */}
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-4 mb-5 border-b-2 border-[#0D0D0D]">
            <div>
              <h2
                id="catalogue-heading"
                className="text-xl sm:text-2xl font-black uppercase text-[#0D0D0D] tracking-[-0.02em]"
              >
                Tout le Catalogue
              </h2>
              <p className="text-xs font-bold text-[#0D0D0D]/75 mt-0.5">
                {processedProducts.length} création{processedProducts.length > 1 ? "s" : ""} disponible{processedProducts.length > 1 ? "s" : ""} à la commande
              </p>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.05em] text-[#0D0D0D]">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF5500]" />
              <span>Filtres &amp; recherche rapide</span>
            </div>
          </div>

          {/* Category Pills Bar */}
          <div className="relative group/pills mb-5 select-none">
            <button
              type="button"
              onClick={() => scrollPills("left")}
              className="absolute -left-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 bg-white hover:bg-[#0D0D0D] border-2 border-[#0D0D0D] text-[#0D0D0D] hover:text-[#FFF8EC] flex items-center justify-center transition-colors cursor-pointer opacity-0 group-hover/pills:opacity-100 hidden sm:flex"
              title="Défiler vers la gauche"
              aria-label="Défiler vers la gauche"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => scrollPills("right")}
              className="absolute -right-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 bg-white hover:bg-[#0D0D0D] border-2 border-[#0D0D0D] text-[#0D0D0D] hover:text-[#FFF8EC] flex items-center justify-center transition-colors cursor-pointer opacity-0 group-hover/pills:opacity-100 hidden sm:flex"
              title="Défiler vers la droite"
              aria-label="Défiler vers la droite"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div
              ref={pillsRef}
              onWheel={(e) => {
                if (pillsRef.current && Math.abs(e.deltaY) > 0) {
                  pillsRef.current.scrollLeft += e.deltaY;
                }
              }}
              className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none snap-x scroll-smooth"
            >
              {categorySelectOptions.map((cat) => {
                const isSelected = selectedCategory === cat.value && !selectedUniverse;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(cat.value);
                      setSelectedUniverse(null);
                    }}
                    className={`flex items-center gap-1.5 px-3 py-2 text-xs font-black uppercase tracking-[0.03em] border-2 border-[#0D0D0D] transition-colors shrink-0 cursor-pointer snap-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D] ${
                      isSelected
                        ? "no-invert bg-[#0D0D0D] text-[#FFF8EC]"
                        : "bg-white text-[#0D0D0D] hover:bg-[#FFD23F]"
                    }`}
                    style={isSelected ? { color: "#FFF8EC" } : undefined}
                  >
                    <span>{cat.label}</span>
                    {cat.count !== undefined && (
                      <span
                        className="text-[10px] font-bold tabular-nums opacity-75"
                        style={isSelected ? { color: "#FFF8EC" } : undefined}
                      >
                        ({cat.count})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filter Toolbar Section (Search, Promo, Dropdowns) */}
          <section
            aria-label="Outils de tri et filtres"
            className="flex flex-col lg:flex-row gap-3 mb-5 items-stretch lg:items-center justify-between select-none"
          >
            {/* Search & Promo filter */}
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center flex-1">
              <div className="relative flex-1 max-w-sm">
                <input
                  type="text"
                  placeholder="Rechercher un objet..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="nb-field w-full h-12 min-h-[48px] pl-10 pr-8 text-base font-semibold bg-white border-2 border-[#0D0D0D] text-[#0D0D0D] placeholder:text-[#0D0D0D]/50"
                  aria-label="Rechercher un objet dans la boutique"
                />
                <svg
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#0D0D0D]"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-6 h-6 bg-[#0D0D0D] text-[#FFF8EC] flex items-center justify-center text-xs font-black cursor-pointer"
                    aria-label="Effacer la recherche"
                  >
                    &times;
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setOnlyOnSale(!onlyOnSale)}
                className={`h-12 px-4 text-xs font-black uppercase tracking-[0.04em] border-2 border-[#0D0D0D] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  onlyOnSale
                    ? "bg-[#FF5500] text-[#0D0D0D]"
                    : "bg-white text-[#0D0D0D] hover:bg-[#FFD23F]"
                }`}
                aria-pressed={onlyOnSale}
              >
                <span>Promotions</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
              <CustomSelect
                value={selectedCategory}
                onChange={(val) => {
                  setSelectedCategory(val);
                  setSelectedUniverse(null);
                }}
                options={categorySelectOptions}
                placeholder="Toutes les catégories"
                showSearch={true}
              />

              <CustomSelect
                value={sortOption}
                onChange={(val) => setSortOption(val)}
                options={sortSelectOptions}
                placeholder="Trier par..."
              />
            </div>
          </section>

          {/* Active Filter Chips & Reset Button */}
          {(searchQuery.trim() !== "" ||
            selectedCategory !== "all" ||
            selectedUniverse !== null ||
            maxPrice !== null ||
            onlyOnSale ||
            sortOption !== "newest") && (
            <div className="flex flex-wrap items-center gap-2 mb-6 font-be-vietnam select-none">
              <span className="text-xs text-[#0D0D0D] font-black uppercase tracking-[0.04em] mr-1">
                Filtres actifs :
              </span>

              {selectedUniverse && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FFD23F] text-[#0D0D0D] border-2 border-[#0D0D0D] text-xs font-black uppercase">
                  <span>
                    Univers : {BOUTIQUE_UNIVERSES.find((u) => u.id === selectedUniverse)?.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedUniverse(null)}
                    className="hover:text-[#FF5500] font-black cursor-pointer"
                    aria-label="Supprimer le filtre univers"
                  >
                    &times;
                  </button>
                </span>
              )}

              {maxPrice !== null && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#7CC6FF] text-[#0D0D0D] border-2 border-[#0D0D0D] text-xs font-black uppercase">
                  <span>Prix ≤ {maxPrice} €</span>
                  <button
                    type="button"
                    onClick={() => setMaxPrice(null)}
                    className="hover:text-[#FF5500] font-black cursor-pointer"
                    aria-label="Supprimer la limite de prix"
                  >
                    &times;
                  </button>
                </span>
              )}

              {searchQuery && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white text-[#0D0D0D] border-2 border-[#0D0D0D] text-xs font-black uppercase">
                  <span>&laquo;&nbsp;{searchQuery}&nbsp;&raquo;</span>
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="hover:text-[#FF5500] font-black cursor-pointer"
                    aria-label="Effacer le mot-clé de recherche"
                  >
                    &times;
                  </button>
                </span>
              )}

              {selectedCategory !== "all" && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white text-[#0D0D0D] border-2 border-[#0D0D0D] text-xs font-black uppercase">
                  <span>{selectedCategory}</span>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("all")}
                    className="hover:text-[#FF5500] font-black cursor-pointer"
                    aria-label="Effacer la catégorie"
                  >
                    &times;
                  </button>
                </span>
              )}

              {onlyOnSale && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FF5500] text-[#0D0D0D] border-2 border-[#0D0D0D] text-xs font-black uppercase">
                  <span>Promotions</span>
                  <button
                    type="button"
                    onClick={() => setOnlyOnSale(false)}
                    className="hover:text-[#FFF8EC] font-black cursor-pointer"
                    aria-label="Désactiver le filtre promotion"
                  >
                    &times;
                  </button>
                </span>
              )}

              {sortOption !== "newest" && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white text-[#0D0D0D] border-2 border-[#0D0D0D] text-xs font-black uppercase">
                  <span>{sortSelectOptions.find((o) => o.value === sortOption)?.label}</span>
                  <button
                    type="button"
                    onClick={() => setSortOption("newest")}
                    className="hover:text-[#FF5500] font-black cursor-pointer"
                    aria-label="Réinitialiser le tri"
                  >
                    &times;
                  </button>
                </span>
              )}

              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("all");
                  setSelectedUniverse(null);
                  setMaxPrice(null);
                  setOnlyOnSale(false);
                  setSortOption("newest");
                }}
                className="text-xs text-[#0D0D0D] hover:text-[#FF5500] underline underline-offset-4 font-black uppercase ml-1 cursor-pointer transition-colors"
              >
                Réinitialiser tout
              </button>
            </div>
          )}

          {/* Loading Spinner */}
          {loading ? (
            <div className="py-24 flex flex-col items-center justify-center gap-4">
              <svg
                className="animate-spin h-8 w-8 text-[#ff4f00]"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
              <span className="text-xs text-zinc-500 font-bold uppercase tracking-widest">
                Chargement de la boutique...
              </span>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center p-10 bg-white border-2 border-[#0D0D0D] max-w-md mx-auto text-center gap-4">
              <h3 className="text-lg font-black uppercase text-[#0D0D0D]">
                Erreur de chargement
              </h3>
              <p className="text-sm font-medium text-[#0D0D0D]/80">{error}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="no-invert h-12 px-6 text-xs font-black uppercase tracking-[0.06em] text-[#FFF8EC] bg-[#0D0D0D] hover:bg-[#FF5500] border-2 border-[#0D0D0D] transition-colors cursor-pointer"
                style={{ color: "#FFF8EC" }}
              >
                <span style={{ color: "#FFF8EC" }}>Réessayer</span>
              </button>
            </div>
          ) : processedProducts.length === 0 ? (
            <div className="py-16 px-6 flex flex-col items-center justify-center gap-4 bg-white border-2 border-[#0D0D0D] max-w-xl mx-auto text-center">
              <h3 className="text-lg font-black uppercase text-[#0D0D0D]">
                Aucun objet ne correspond à ta sélection
              </h3>
              <p className="text-sm font-medium text-[#0D0D0D]/80 max-w-md leading-relaxed">
                Essaie de modifier tes filtres, de vider la barre de recherche ou de choisir un autre univers.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("all");
                  setSelectedUniverse(null);
                  setMaxPrice(null);
                  setOnlyOnSale(false);
                  setSortOption("newest");
                }}
                className="no-invert h-12 px-6 text-xs font-black uppercase tracking-[0.06em] text-[#FFF8EC] bg-[#0D0D0D] hover:bg-[#FF5500] border-2 border-[#0D0D0D] transition-colors cursor-pointer"
                style={{ color: "#FFF8EC" }}
              >
                <span style={{ color: "#FFF8EC" }}>Réinitialiser les filtres</span>
              </button>
            </div>
          ) : (
            <>
              {/* Products Grid: 2 columns on mobile, 3 on tablet, 4 on desktop */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6 mb-8">
                {displayedProducts.map((p, index) => (
                  <div key={p.id} className="h-full animate-reveal">
                    <ProductCard product={p} priority={index < 4} />
                  </div>
                ))}
              </div>

              {/* Infinite Scroll Trigger element */}
              <div id="infinite-scroll-trigger" className="h-10 w-full flex items-center justify-center">
                {visibleCount < processedProducts.length && (
                  <div className="flex flex-col items-center gap-3 py-6">
                    <svg
                      className="animate-spin h-6 w-6 text-[#ff4f00]"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    <span className="text-[10px] text-zinc-500 font-extrabold uppercase tracking-widest font-sans animate-pulse">
                      Chargement de nouveaux objets...
                    </span>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Crawlable catalogue for search engine bots without JS */}
          {products.length > 0 && (
            <div className="sr-only" aria-hidden="true">
              <h2>Catalogue complet de nos créations 3D</h2>
              <ul>
                {products.map((p) => (
                  <li key={`crawl-idx-${p.id}`}>
                    <a href={`/product/${p.slug}`}>
                      {p.name} - {p.price}€
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* 4. Sélection éditoriale de l'atelier (Les pépites de l'atelier) */}
        <BoutiqueEditorialSelection products={products} />

        {/* 5. Engagements de l'atelier (Comines, Artisanal, PLA Bio, Port offert) */}
        <BoutiqueReassuranceBar freeShippingThreshold={shippingThreshold} />
      </main>

      {/* 6. Footer (Light Theme) */}
      <Footer variant="home-couleurs" />
    </div>
  );
}

export default function BoutiqueClient({
  initialProducts = [],
  initialCategory,
  initialQuery,
  featuredDrop,
}: {
  initialProducts?: Product[];
  initialCategory?: string;
  initialQuery?: string;
  featuredDrop?: Drop | null;
}) {
  return (
    <Suspense fallback={null}>
      <BoutiqueClientContent
        initialProducts={initialProducts}
        initialCategory={initialCategory}
        initialQuery={initialQuery}
        featuredDrop={featuredDrop}
      />
    </Suspense>
  );
}
