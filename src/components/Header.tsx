"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/context/CartContext";
import { useTranslation } from "@/context/LanguageContext";
import MotionNavigationMenu, {
  DesktopMegaMenuPanel,
  type DesktopMenuTab,
} from "@/components/MotionNavigationMenu";
import MobileMenuDrawer from "@/components/MobileMenuDrawer";
import VacationBanner from "@/components/VacationBanner";
import StrokeSpoolioLogo from "@/components/StrokeSpoolioLogo";
import { Search, X, Loader2, ArrowRight } from "lucide-react";

interface HeaderProps {
  className?: string;
  isDark?: boolean;
  variant?: "default" | "home" | "home-light";
  isOnOrange?: boolean;
}

const POPULAR_SEARCH_TAGS = [
  { label: "Dragons", query: "dragon" },
  { label: "Objets tactiles", query: "tactile" },
  { label: "Blind Bags", query: "blind-bag" },
  { label: "Art toys", query: "art-toys" },
  { label: "Boussole", query: "boussole" },
  { label: "Clickers", query: "clicker" },
];

const QUICK_PAGE_SHORTCUTS = [
  { title: "Toute la Boutique", href: "/boutique" },
  { title: "Boussole Sensorielle", href: "/boussole-sensorielle" },
  { title: "Créateur de Clicker", href: "/createur-cliqueur" },
  { title: "Blind Bags", href: "/blind-bags" },
];

export default function Header({
  isDark = false,
  variant = "default",
  isOnOrange = false,
}: HeaderProps) {
  const { t } = useTranslation();
  const [theme, setTheme] = useState<"dark" | "light">("light");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [activeDesktopTab, setActiveDesktopTab] = useState<DesktopMenuTab>(null);
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const { cartCount, setIsCartOpen } = useCart();
  const [isBouncing, setIsBouncing] = useState<boolean>(false);

  const cancelScheduledClose = useCallback(() => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  }, []);

  const scheduleDesktopClose = useCallback(() => {
    cancelScheduledClose();
    closeTimeoutRef.current = setTimeout(() => {
      setActiveDesktopTab(null);
    }, 180);
  }, [cancelScheduledClose]);

  useEffect(() => {
    return () => cancelScheduledClose();
  }, [cancelScheduledClose]);

  // Close desktop menu when clicking outside header
  useEffect(() => {
    if (!activeDesktopTab) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setActiveDesktopTab(null);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [activeDesktopTab]);

  useEffect(() => {
    if (cartCount > 0) {
      setIsBouncing(true);
      const timer = setTimeout(() => setIsBouncing(false), 500);
      return () => clearTimeout(timer);
    }
  }, [cartCount]);

  const [isSticky, setIsSticky] = useState<boolean>(false);
  const [isPastHero, setIsPastHero] = useState<boolean>(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsSticky(window.scrollY > 20);
      if (variant === "home-light") {
        const heroEl = document.getElementById("hero-couleurs");
        if (heroEl) {
          const rect = heroEl.getBoundingClientRect();
          setIsPastHero(rect.bottom <= 80);
        } else {
          setIsPastHero(window.scrollY > window.innerHeight * 0.9);
        }
      }
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [variant]);

  const [mounted, setMounted] = useState<boolean>(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLogoClick = () => {
    setActiveDesktopTab(null);
    if (typeof window !== "undefined") {
      const clicks = ((window as any)._spoolioLogoClicks =
        ((window as any)._spoolioLogoClicks || 0) + 1);
      if (clicks >= 3) {
        window.dispatchEvent(new CustomEvent("unlock-spooly"));
        (window as any)._spoolioLogoClicks = 0;
      } else {
        setTimeout(() => {
          (window as any)._spoolioLogoClicks = 0;
        }, 1500);
      }
    }
  };

  // Live search state
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searchResults, setSearchResults] = useState<{
    products: any[];
    blogPosts: any[];
    pages: any[];
    aiAnswer?: string;
  }>({ products: [], blogPosts: [], pages: [] });
  const [searching, setSearching] = useState<boolean>(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchOpen) {
      setActiveDesktopTab(null);
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 75);
      return () => clearTimeout(timer);
    }
  }, [isSearchOpen]);

  useEffect(() => {
    document.documentElement.classList.add("light");
    document.documentElement.classList.remove("dark");
    setTheme("light");
  }, []);

  useEffect(() => {
    if (isMobileMenuOpen || isSearchOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen, isSearchOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!isSearchOpen) return;
    const delayDebounceFn = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(searchQuery)}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data);
        }
      } catch (e) {
        console.error("Error fetching search results:", e);
      } finally {
        setSearching(false);
      }
    }, 200);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, isSearchOpen]);

  const toggleTheme = () => {
    setTheme("light");
  };

  const isHomeExpanded = variant === "home" && !isSticky;
  const isHomeLight = variant === "home-light";
  const hasOpenOverlay = Boolean(activeDesktopTab) || isSearchOpen;

  const headerBgClass = hasOpenOverlay
    ? "bg-[#FFF8EC] border-b-2 border-[#0D0D0D]"
    : isHomeLight
      ? isPastHero
        ? "bg-[#FFF8EC] border-b-2 border-[#0D0D0D]"
        : "bg-transparent border-b-2 border-transparent"
      : isHomeExpanded
        ? "header-dark bg-transparent border-transparent"
        : isDark
          ? `header-dark ${isSticky ? "bg-[#0D0D0D] border-b-2 border-[#FFF8EC]/20" : "bg-transparent border-transparent"}`
          : "header-light bg-[#FFF8EC] border-b-2 border-[#0D0D0D]";

  const effectiveDark = Boolean(isDark && !isHomeLight && !hasOpenOverlay);

  return (
    <>
      <header
        ref={headerRef}
        data-header-theme={
          isHomeLight ? "home-light" : isHomeExpanded ? "dark" : effectiveDark ? "dark" : "light"
        }
        onMouseLeave={scheduleDesktopClose}
        onMouseEnter={cancelScheduledClose}
        onBlur={(e) => {
          if (
            activeDesktopTab &&
            headerRef.current &&
            e.relatedTarget &&
            !headerRef.current.contains(e.relatedTarget as Node)
          ) {
            setActiveDesktopTab(null);
          }
        }}
        className={`${isHomeExpanded ? "absolute top-0 left-0 right-0" : "fixed top-0 left-0 right-0"} z-[99999] w-full transition-colors duration-200 ${headerBgClass}`}
      >
        <VacationBanner />

        <div
          className={`w-full max-w-[1440px] mx-auto transition-all duration-200 relative z-10 ${
            isHomeExpanded
              ? "px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 py-3 md:pt-5 md:pb-3.5"
              : isSticky
                ? "h-16 md:h-20 px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12"
                : "h-20 md:h-24 px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12"
          }`}
        >
          {/* DESKTOP HEADER */}
          {isHomeExpanded ? (
            <div className="hidden md:flex flex-col items-center w-full gap-2.5">
              <div className="w-full grid grid-cols-[1fr_auto_1fr] items-center">
                <div />
                <div className="flex items-center justify-center">
                  <Link
                    href="/"
                    onClick={handleLogoClick}
                    className="flex items-center justify-center cursor-pointer no-invert group"
                    title="Spoolio - Accueil"
                  >
                    <StrokeSpoolioLogo className="h-20 lg:h-24 xl:h-28 w-auto" />
                  </Link>
                </div>
                <div className="flex items-center justify-end gap-2 lg:gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsSearchOpen((prev) => !prev)}
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 header-search-btn border-2 ${
                      isSearchOpen
                        ? "no-invert bg-[#0D0D0D] text-[#FFF8EC] border-[#0D0D0D]"
                        : "bg-transparent hover:bg-white/15 text-white border-white no-invert"
                    }`}
                    title={isSearchOpen ? "Fermer la recherche (ESC)" : "Rechercher (Cmd+K)"}
                    aria-label={isSearchOpen ? "Fermer la recherche" : "Rechercher"}
                  >
                    {isSearchOpen ? (
                      <X className="w-4 h-4" style={{ color: "#FFF8EC" }} aria-hidden="true" />
                    ) : (
                      <Search className="w-4 h-4 text-white" style={{ color: "#ffffff" }} aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsCartOpen(true)}
                    className={`relative w-10 h-10 flex items-center justify-center bg-[#FF5500] hover:bg-[#0D0D0D] text-[#0D0D0D] hover:text-[#FFF8EC] border-2 border-[#0D0D0D] rounded-full transition-colors cursor-pointer shrink-0 ${
                      isBouncing ? "animate-bouncy-cart" : ""
                    }`}
                    title="Ouvrir le panier"
                    aria-label="Ouvrir le panier"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                    {cartCount > 0 && (
                      <span className="no-invert absolute -top-1 -right-1 bg-[#FF5500] border border-[#0D0D0D] text-[#0D0D0D] text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center">
                        {cartCount}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              <div className="w-full flex items-center justify-center h-10">
                <MotionNavigationMenu
                  isDark={true}
                  activeTab={activeDesktopTab}
                  onActiveTabChange={setActiveDesktopTab}
                  onCancelClose={cancelScheduledClose}
                  onScheduleClose={scheduleDesktopClose}
                />
              </div>
            </div>
          ) : (
            <div className="hidden md:grid md:grid-cols-[1fr_auto_1fr] items-center w-full h-full">
              {/* ZONE GAUCHE : Logo */}
              <div className="flex items-center justify-start min-w-0">
                <Link
                  href="/"
                  onClick={handleLogoClick}
                  className="flex items-center cursor-pointer no-invert shrink-0"
                  title="Spoolio - Accueil"
                >
                  <Image
                    src={
                      effectiveDark
                        ? "/images/logo-spoolio-eyes-white.png"
                        : "/images/logo-spoolio-eyes.png"
                    }
                    alt="Spoolio Logo"
                    width={136}
                    height={40}
                    priority
                    className="h-8 lg:h-9 w-auto object-contain header-logo"
                  />
                </Link>
              </div>

              {/* ZONE CENTRALE : Navigation */}
              <div className="flex items-center justify-center h-full px-1 lg:px-3">
                <MotionNavigationMenu
                  isDark={effectiveDark}
                  isOnOrange={isHomeLight && !isPastHero && isOnOrange && !hasOpenOverlay}
                  activeTab={activeDesktopTab}
                  onActiveTabChange={(tab) => {
                    if (tab) setIsSearchOpen(false);
                    setActiveDesktopTab(tab);
                  }}
                  onCancelClose={cancelScheduledClose}
                  onScheduleClose={scheduleDesktopClose}
                />
              </div>

              {/* ZONE DROITE : Boutons ronds Recherche & Panier (exceptions conservées) */}
              <div className="flex items-center justify-end gap-2 lg:gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsSearchOpen((prev) => !prev)}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 header-search-btn border-2 ${
                    isSearchOpen
                      ? "no-invert bg-[#0D0D0D] text-[#FFF8EC] border-[#0D0D0D] search-active"
                      : effectiveDark
                        ? "bg-transparent hover:bg-white/15 text-white border-white no-invert"
                        : "bg-transparent hover:bg-[#0D0D0D]/10 text-[#0D0D0D] border-[#0D0D0D]"
                  }`}
                  title={isSearchOpen ? "Fermer la recherche (ESC)" : "Rechercher (Cmd+K)"}
                  aria-label={isSearchOpen ? "Fermer la recherche" : "Rechercher"}
                >
                  {isSearchOpen ? (
                    <X className="w-4 h-4" style={{ color: "#FFF8EC" }} aria-hidden="true" />
                  ) : (
                    <Search
                      className={`w-4 h-4 ${effectiveDark ? "text-white" : "text-[#0D0D0D]"}`}
                      aria-hidden="true"
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setIsCartOpen(true)}
                  className={`no-invert relative w-10 h-10 flex items-center justify-center rounded-full transition-colors cursor-pointer shrink-0 bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] border-2 border-[#0D0D0D] ${
                    isBouncing ? "animate-bouncy-cart" : ""
                  }`}
                  title="Ouvrir le panier"
                  aria-label="Ouvrir le panier"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    style={{ color: "#FFF8EC" }}
                    aria-hidden="true"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  {cartCount > 0 && (
                    <span
                      className="no-invert absolute -top-1 -right-1 bg-[#FF5500] border border-[#0D0D0D] text-[#0D0D0D] text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center"
                      style={{ color: "#0D0D0D" }}
                    >
                      {cartCount}
                    </span>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* MOBILE / TABLET HEADER (below md) */}
          <div className={`flex md:hidden items-center justify-between w-full relative ${isHomeExpanded ? "min-h-[76px]" : "h-full"}`}>
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className={`w-10 h-10 flex items-center justify-center transition-colors cursor-pointer z-50 ${
                effectiveDark || isHomeExpanded
                  ? "bg-transparent text-white no-invert"
                  : "bg-transparent text-[#0D0D0D]"
              }`}
              title="Menu"
              aria-label={isMobileMenuOpen ? "Fermer le menu mobile" : "Ouvrir le menu mobile"}
            >
              {isMobileMenuOpen ? (
                <X className="w-6 h-6" aria-hidden="true" />
              ) : (
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h12" />
                </svg>
              )}
            </button>

            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-auto flex items-center justify-center">
              <Link
                href="/"
                onClick={handleLogoClick}
                className="flex items-center justify-center cursor-pointer no-invert"
              >
                {isHomeExpanded ? (
                  <StrokeSpoolioLogo className="h-14 sm:h-16 w-auto" />
                ) : (
                  <Image
                    src={
                      effectiveDark
                        ? "/images/logo-spoolio-eyes-white.png"
                        : "/images/logo-spoolio-eyes.png"
                    }
                    alt="Spoolio Logo"
                    width={130}
                    height={38}
                    priority
                    className="h-8 sm:h-9 w-auto object-contain header-logo"
                  />
                )}
              </Link>
            </div>

            <div className="flex items-center gap-2 z-30">
              <button
                type="button"
                onClick={() => setIsSearchOpen((prev) => !prev)}
                className={`w-9.5 h-9.5 rounded-full flex items-center justify-center transition-colors cursor-pointer header-search-btn border-2 ${
                  isSearchOpen
                    ? "no-invert bg-[#0D0D0D] text-[#FFF8EC] border-[#0D0D0D] search-active"
                    : effectiveDark || isHomeExpanded
                      ? "bg-transparent text-white border-white no-invert"
                      : "bg-transparent text-[#0D0D0D] border-[#0D0D0D]"
                }`}
                title={isSearchOpen ? "Fermer la recherche (ESC)" : "Rechercher"}
                aria-label={isSearchOpen ? "Fermer la recherche" : "Rechercher"}
              >
                {isSearchOpen ? (
                  <X className="w-4 h-4" style={{ color: "#FFF8EC" }} aria-hidden="true" />
                ) : (
                  <Search
                    className={`w-4 h-4 ${effectiveDark || isHomeExpanded ? "text-white" : "text-[#0D0D0D]"}`}
                    aria-hidden="true"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                className={`no-invert relative w-9.5 h-9.5 flex items-center justify-center rounded-full transition-colors cursor-pointer bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] border-2 border-[#0D0D0D] ${
                  isBouncing ? "animate-bouncy-cart" : ""
                }`}
                title="Ouvrir le panier"
                aria-label="Ouvrir le panier"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  style={{ color: "#FFF8EC" }}
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                {cartCount > 0 && (
                  <span
                    className="no-invert absolute -top-1 -right-1 bg-[#FF5500] border border-[#0D0D0D] text-[#0D0D0D] text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center"
                    style={{ color: "#0D0D0D" }}
                  >
                    {cartCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* FULL-WIDTH DESKTOP MEGA-MENU PANEL (collé directement sous le header, zéro espace) */}
        <DesktopMegaMenuPanel
          activeTab={activeDesktopTab}
          onClose={() => setActiveDesktopTab(null)}
          onMouseEnter={cancelScheduledClose}
        />

        {/* SEARCH DROPDOWN PANEL (plein largeur, plat, sans ombre ni flou ni emojis) */}
        {isSearchOpen && (
          <div className="w-full bg-[#FFF8EC] border-t-2 border-b-2 border-[#0D0D0D] text-[#0D0D0D] font-be-vietnam">
            <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-5 space-y-4">
              <div className="flex items-stretch gap-2">
                <div className="relative flex-1 flex items-center">
                  <Search
                    className="w-5 h-5 text-[#0D0D0D] absolute left-3.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Rechercher un art toy, un clicker, un univers..."
                    aria-label="Rechercher dans la boutique"
                    className="nb-field w-full h-12 min-h-[48px] pl-11 pr-10 bg-white border-2 border-[#0D0D0D] text-base font-semibold text-[#0D0D0D] placeholder:text-[#0D0D0D]/50"
                  />
                  {searching ? (
                    <Loader2 className="w-5 h-5 animate-spin text-[#FF5500] absolute right-3.5" aria-hidden="true" />
                  ) : searchQuery ? (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2 p-2 text-[#0D0D0D] hover:text-[#FF5500] cursor-pointer"
                      aria-label="Effacer la recherche"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => setIsSearchOpen(false)}
                  className="hidden sm:inline-flex items-center gap-1.5 h-12 px-4 border-2 border-[#0D0D0D] bg-white hover:bg-[#0D0D0D] text-xs font-black uppercase text-[#0D0D0D] hover:text-[#FFF8EC] transition-colors cursor-pointer shrink-0"
                >
                  <span>Fermer</span>
                  <kbd className="text-[10px] font-mono">ESC</kbd>
                </button>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                <span className="text-[11px] font-black text-[#0D0D0D]/75 uppercase tracking-[0.06em] shrink-0">
                  Idées :
                </span>
                {POPULAR_SEARCH_TAGS.map((tag) => (
                  <button
                    key={tag.label}
                    type="button"
                    onClick={() => setSearchQuery(tag.query)}
                    className={`inline-flex items-center px-3 py-1.5 text-xs font-black uppercase tracking-[0.03em] border-2 border-[#0D0D0D] shrink-0 cursor-pointer transition-colors ${
                      searchQuery.toLowerCase() === tag.query.toLowerCase()
                        ? "bg-[#FF5500] text-[#0D0D0D]"
                        : "bg-white hover:bg-[#FFD23F] text-[#0D0D0D]"
                    }`}
                  >
                    {tag.label}
                  </button>
                ))}
              </div>

              <div className="max-h-[min(65vh,480px)] overflow-y-auto pr-1 pt-2 pb-3 space-y-6">
                {searchQuery && searchResults.aiAnswer && (
                  <div className="p-4 bg-[#FFD23F] border-2 border-[#0D0D0D] text-xs text-[#0D0D0D] leading-relaxed space-y-1">
                    <div className="font-black uppercase text-[10px] tracking-[0.08em]">
                      Conseil de l&apos;Atelier Spoolio
                    </div>
                    <p className="font-semibold">{searchResults.aiAnswer}</p>
                  </div>
                )}

                {searchQuery ? (
                  <div className="space-y-6">
                    {searchResults.products?.length > 0 && (
                      <div>
                        <h5 className="text-xs font-black text-[#0D0D0D] uppercase tracking-[0.06em] mb-3">
                          Produits ({searchResults.products.length})
                        </h5>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                          {searchResults.products.map((p: any) => {
                            const rawPrice = p.price;
                            const formattedPrice =
                              typeof rawPrice === "number"
                                ? rawPrice.toFixed(2).replace(".", ",")
                                : !isNaN(parseFloat(rawPrice))
                                  ? parseFloat(rawPrice).toFixed(2).replace(".", ",")
                                  : rawPrice;
                            const imgUrl = p.image || p.images?.[0]?.src;

                            return (
                              <Link
                                key={p.id}
                                href={`/product/${p.slug}`}
                                onClick={() => setIsSearchOpen(false)}
                                className="group flex flex-col bg-white hover:bg-[#FFD23F] border-2 border-[#0D0D0D] transition-colors"
                              >
                                <div className="relative w-full aspect-square bg-white border-b-2 border-[#0D0D0D] overflow-hidden">
                                  {imgUrl ? (
                                    <Image
                                      src={imgUrl}
                                      alt={p.name}
                                      fill
                                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 200px"
                                      className="object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-xs font-black uppercase text-[#0D0D0D]/40">
                                      Spoolio
                                    </div>
                                  )}
                                </div>
                                <div className="p-3 flex-1 flex flex-col justify-between gap-1.5">
                                  <h4 className="font-black text-xs sm:text-sm uppercase text-[#0D0D0D] line-clamp-1">
                                    {p.name}
                                  </h4>
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs font-black text-[#0D0D0D]">
                                      {formattedPrice} €
                                    </span>
                                    <span className="text-[10px] font-black uppercase text-[#0D0D0D] flex items-center gap-0.5">
                                      Voir <ArrowRight className="w-3 h-3" aria-hidden="true" />
                                    </span>
                                  </div>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {searchResults.blogPosts?.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between mb-2.5">
                          <h5 className="text-xs font-black text-[#0D0D0D] uppercase tracking-[0.06em]">
                            Articles d&apos;Atelier ({searchResults.blogPosts.length})
                          </h5>
                          <Link
                            href="/blog"
                            onClick={() => setIsSearchOpen(false)}
                            className="text-xs font-black uppercase text-[#0D0D0D] hover:text-[#FF5500]"
                          >
                            Tous les articles →
                          </Link>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {searchResults.blogPosts.slice(0, 4).map((post: any) => (
                            <Link
                              key={post.id}
                              href={`/blog/${post.slug}`}
                              onClick={() => setIsSearchOpen(false)}
                              className="flex items-center justify-between gap-3 p-3 bg-white hover:bg-[#FFD23F] border-2 border-[#0D0D0D] transition-colors text-xs font-black text-[#0D0D0D]"
                            >
                              <span className="truncate">{post.title}</span>
                              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {searchResults.pages?.length > 0 && (
                      <div>
                        <h5 className="text-xs font-black text-[#0D0D0D] uppercase tracking-[0.06em] mb-2">
                          Pages ({searchResults.pages.length})
                        </h5>
                        <div className="flex flex-wrap gap-2">
                          {searchResults.pages.map((p: any, idx: number) => (
                            <Link
                              key={idx}
                              href={p.isStatic ? `/${p.slug}` : `/page/${p.slug}`}
                              onClick={() => setIsSearchOpen(false)}
                              className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-[#FFD23F] border-2 border-[#0D0D0D] transition-colors text-xs font-black text-[#0D0D0D]"
                            >
                              <span>{p.title}</span>
                              <ArrowRight className="w-3 h-3" aria-hidden="true" />
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {searchResults.products?.length === 0 &&
                      searchResults.blogPosts?.length === 0 &&
                      searchResults.pages?.length === 0 &&
                      !searching && (
                        <div className="text-center py-10 px-4 bg-white border-2 border-[#0D0D0D] space-y-3">
                          <p className="text-sm font-black uppercase text-[#0D0D0D]">
                            Aucun objet trouvé pour &laquo;&nbsp;{searchQuery}&nbsp;&raquo;
                          </p>
                          <p className="text-xs font-semibold text-[#0D0D0D]/80 max-w-sm mx-auto">
                            Essaie avec un mot-clé plus simple comme &laquo;&nbsp;dragon&nbsp;&raquo;, &laquo;&nbsp;fidget&nbsp;&raquo;, &laquo;&nbsp;clicker&nbsp;&raquo;, ou parcours nos créations.
                          </p>
                          <Link
                            href="/boutique"
                            onClick={() => setIsSearchOpen(false)}
                            className="no-invert inline-flex items-center gap-2 h-11 px-6 bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.06em] transition-colors"
                            style={{ color: "#FFF8EC" }}
                          >
                            <span style={{ color: "#FFF8EC" }}>Explorer la boutique</span>
                            <ArrowRight className="w-3.5 h-3.5" style={{ color: "#FFF8EC" }} aria-hidden="true" />
                          </Link>
                        </div>
                      )}
                  </div>
                ) : (
                  <div className="space-y-6">
                    {searchResults.products?.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <h5 className="text-xs font-black text-[#0D0D0D] uppercase tracking-[0.06em]">
                            Coups de cœur de l&apos;atelier
                          </h5>
                          <Link
                            href="/boutique"
                            onClick={() => setIsSearchOpen(false)}
                            className="text-xs font-black uppercase text-[#0D0D0D] hover:text-[#FF5500]"
                          >
                            Voir tout →
                          </Link>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                          {searchResults.products.slice(0, 4).map((p: any) => {
                            const rawPrice = p.price;
                            const formattedPrice =
                              typeof rawPrice === "number"
                                ? rawPrice.toFixed(2).replace(".", ",")
                                : !isNaN(parseFloat(rawPrice))
                                  ? parseFloat(rawPrice).toFixed(2).replace(".", ",")
                                  : rawPrice;
                            const imgUrl = p.image || p.images?.[0]?.src;

                            return (
                              <Link
                                key={p.id}
                                href={`/product/${p.slug}`}
                                onClick={() => setIsSearchOpen(false)}
                                className="group flex flex-col bg-white hover:bg-[#FFD23F] border-2 border-[#0D0D0D] transition-colors"
                              >
                                <div className="relative w-full aspect-square bg-white border-b-2 border-[#0D0D0D] overflow-hidden">
                                  {imgUrl ? (
                                    <Image
                                      src={imgUrl}
                                      alt={p.name}
                                      fill
                                      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 200px"
                                      className="object-cover"
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-xs font-black uppercase text-[#0D0D0D]/40">
                                      Spoolio
                                    </div>
                                  )}
                                </div>
                                <div className="p-3 flex-1 flex flex-col justify-between gap-1.5">
                                  <h4 className="font-black text-xs sm:text-sm uppercase text-[#0D0D0D] line-clamp-1">
                                    {p.name}
                                  </h4>
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs font-black text-[#0D0D0D]">
                                      {formattedPrice} €
                                    </span>
                                    <span className="text-[10px] font-black uppercase text-[#0D0D0D] flex items-center gap-0.5">
                                      Voir <ArrowRight className="w-3 h-3" aria-hidden="true" />
                                    </span>
                                  </div>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div>
                      <h5 className="text-xs font-black text-[#0D0D0D] uppercase tracking-[0.06em] mb-2.5">
                        Accès directs
                      </h5>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {QUICK_PAGE_SHORTCUTS.map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setIsSearchOpen(false)}
                            className="flex items-center justify-between gap-2 p-3 bg-white hover:bg-[#FFD23F] border-2 border-[#0D0D0D] transition-colors text-xs font-black uppercase text-[#0D0D0D]"
                          >
                            <span className="truncate">{item.title}</span>
                            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Voile plat pour recherche ou mega-menu ouvert */}
      {(isSearchOpen || activeDesktopTab) && (
        <div
          onClick={() => {
            setIsSearchOpen(false);
            setActiveDesktopTab(null);
          }}
          className="fixed inset-0 bg-[#0D0D0D]/45 z-[99998]"
          aria-hidden="true"
        />
      )}

      {/* Mobile Drawer Navigation Menu */}
      {mounted &&
        createPortal(
          <MobileMenuDrawer
            isOpen={isMobileMenuOpen}
            onClose={() => setIsMobileMenuOpen(false)}
            onOpenSearch={() => setIsSearchOpen(true)}
            theme={theme}
            toggleTheme={toggleTheme}
            t={t}
          />,
          document.body
        )}
    </>
  );
}
