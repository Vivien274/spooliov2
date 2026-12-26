"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Search,
  X,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  Compass,
  Layers,
  Moon,
  MousePointerClick,
  Bot,
  Shield,
  Eye,
  Package,
  Ghost,
  Gem,
  Sprout,
  Hand,
} from "lucide-react";
import {
  SHOP_UNIVERSES,
  COLLECTIONS_LIST,
  WORKSHOP_PAGES,
  NavUnivers,
} from "@/config/navigationConfig";

const COLLECTION_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Moon,
  MousePointerClick,
  Bot,
  Shield,
  Eye,
  Package,
  Ghost,
  Gem,
  Sprout,
  Hand,
};

interface MobileMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSearch: () => void;
  theme: "dark" | "light";
  toggleTheme: () => void;
  t: (key: string) => string;
}

type ViewState = "main" | "shop" | "universe" | "collections" | "atelier";

export default function MobileMenuDrawer({
  isOpen,
  onClose,
  onOpenSearch,
}: MobileMenuDrawerProps) {
  const [currentView, setCurrentView] = useState<ViewState>("main");
  const [selectedUniverseId, setSelectedUniverseId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      const timer = setTimeout(() => {
        setCurrentView("main");
        setSelectedUniverseId(null);
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const goToView = (view: ViewState, universeId: string | null = null) => {
    setCurrentView(view);
    if (universeId !== null) {
      setSelectedUniverseId(universeId);
    }
  };

  const goBack = () => {
    if (currentView === "universe") {
      setCurrentView("shop");
      setSelectedUniverseId(null);
    } else {
      setCurrentView("main");
      setSelectedUniverseId(null);
    }
  };

  const selectedUniverse: NavUnivers | undefined = SHOP_UNIVERSES.find(
    (u) => u.id === selectedUniverseId
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[99999] flex md:hidden font-be-vietnam select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
    >
      {/* Voile plat sans flou */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#0D0D0D]/70"
        aria-hidden="true"
      />

      {/* Panneau néo-brutaliste crème */}
      <div className="relative w-[360px] max-w-[90vw] h-full bg-[#FFF8EC] border-r-2 border-[#0D0D0D] flex flex-col justify-between z-10 text-[#0D0D0D]">
        {/* En-tête */}
        <div className="flex items-center justify-between px-5 h-16 border-b-2 border-[#0D0D0D] shrink-0 bg-[#FFF8EC]">
          {currentView === "main" ? (
            <Link href="/" onClick={onClose} className="flex items-center">
              <Image
                src="/images/logo-spoolio-eyes.png"
                alt="Spoolio"
                width={100}
                height={30}
                className="h-7 w-auto object-contain"
              />
            </Link>
          ) : (
            <button
              type="button"
              onClick={goBack}
              className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D] hover:text-[#FF5500] py-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>
                {currentView === "shop" && "Boutique"}
                {currentView === "collections" && "Collections"}
                {currentView === "atelier" && "L'Atelier"}
                {currentView === "universe" && (selectedUniverse?.label || "Boutique")}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 border-2 border-[#0D0D0D] bg-white hover:bg-[#0D0D0D] text-[#0D0D0D] hover:text-[#FFF8EC] flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Fermer le menu"
            title="Fermer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Navigation drill-down */}
        <div className="flex-1 overflow-y-auto px-5 py-3">
          {currentView === "main" && (
            <nav className="flex flex-col divide-y divide-[#0D0D0D]/20">
              <button
                type="button"
                onClick={() => goToView("shop")}
                className="w-full flex items-center justify-between py-4 text-left cursor-pointer group"
              >
                <span className="font-black uppercase text-xl tracking-[-0.02em] text-[#0D0D0D] group-hover:text-[#FF5500]">
                  Boutique
                </span>
                <ChevronRight className="w-5 h-5 text-[#0D0D0D]" aria-hidden="true" />
              </button>

              <Link
                href="/noel"
                onClick={onClose}
                className="w-full flex items-center justify-between py-4 text-left group"
              >
                <span className="font-black uppercase text-xl tracking-[-0.02em] text-[#0D0D0D] group-hover:text-[#FF5500]">
                  Noël
                </span>
                <span className="text-[10px] font-black uppercase tracking-[0.06em] text-[#0D0D0D] bg-[#FF5500] border border-[#0D0D0D] px-2 py-0.5">
                  2026
                </span>
              </Link>

              <Link
                href="/drops"
                onClick={onClose}
                className="w-full flex items-center justify-between py-4 text-left group"
              >
                <span className="font-black uppercase text-xl tracking-[-0.02em] text-[#0D0D0D] group-hover:text-[#FF5500]">
                  Drops
                </span>
                <ArrowRight className="w-4 h-4 text-[#0D0D0D]" aria-hidden="true" />
              </Link>

              <Link
                href="/nouveautes"
                onClick={onClose}
                className="w-full flex items-center justify-between py-4 text-left group"
              >
                <span className="font-black uppercase text-xl tracking-[-0.02em] text-[#0D0D0D] group-hover:text-[#FF5500]">
                  Nouveautés
                </span>
                <ArrowRight className="w-4 h-4 text-[#0D0D0D]" aria-hidden="true" />
              </Link>

              <Link
                href="/blind-bags"
                onClick={onClose}
                className="w-full flex items-center justify-between py-4 text-left group"
              >
                <span className="font-black uppercase text-xl tracking-[-0.02em] text-[#0D0D0D] group-hover:text-[#FF5500]">
                  Blind Bags
                </span>
                <ArrowRight className="w-4 h-4 text-[#0D0D0D]" aria-hidden="true" />
              </Link>

              <button
                type="button"
                onClick={() => goToView("collections")}
                className="w-full flex items-center justify-between py-4 text-left cursor-pointer group"
              >
                <span className="font-black uppercase text-xl tracking-[-0.02em] text-[#0D0D0D] group-hover:text-[#FF5500]">
                  Collections
                </span>
                <ChevronRight className="w-5 h-5 text-[#0D0D0D]" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => goToView("atelier")}
                className="w-full flex items-center justify-between py-4 text-left cursor-pointer group"
              >
                <span className="font-black uppercase text-xl tracking-[-0.02em] text-[#0D0D0D] group-hover:text-[#FF5500]">
                  L&apos;Atelier
                </span>
                <ChevronRight className="w-5 h-5 text-[#0D0D0D]" aria-hidden="true" />
              </button>
            </nav>
          )}

          {currentView === "shop" && (
            <nav className="flex flex-col divide-y divide-[#0D0D0D]/20">
              <Link
                href="/boutique"
                onClick={onClose}
                className="w-full flex items-center justify-between py-3.5 text-left"
              >
                <span className="text-xs font-black uppercase tracking-[0.06em] text-[#FF5500]">
                  Tout le catalogue
                </span>
                <ArrowRight className="w-4 h-4 text-[#FF5500]" aria-hidden="true" />
              </Link>

              {SHOP_UNIVERSES.map((univ) => (
                <button
                  key={univ.id}
                  type="button"
                  onClick={() => goToView("universe", univ.id)}
                  className="w-full flex items-center justify-between py-4 text-left cursor-pointer group"
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-black uppercase text-base text-[#0D0D0D] group-hover:text-[#FF5500]">
                      {univ.label}
                    </div>
                    <p className="text-xs font-medium text-[#0D0D0D]/70 mt-0.5">
                      {univ.shortDesc}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-[#0D0D0D] shrink-0" aria-hidden="true" />
                </button>
              ))}
            </nav>
          )}

          {currentView === "universe" && selectedUniverse && (
            <nav className="flex flex-col divide-y divide-[#0D0D0D]/20">
              <Link
                href={selectedUniverse.href}
                onClick={onClose}
                className="w-full flex items-center justify-between py-3.5 text-left"
              >
                <span className="text-xs font-black uppercase tracking-[0.06em] text-[#FF5500]">
                  Tout voir
                </span>
                <ArrowRight className="w-4 h-4 text-[#FF5500]" aria-hidden="true" />
              </Link>

              {selectedUniverse.categories.map((cat) => (
                <Link
                  key={cat.href}
                  href={cat.href}
                  onClick={onClose}
                  className="w-full flex items-center justify-between py-3.5 text-left group"
                >
                  <span className="font-extrabold text-sm text-[#0D0D0D] group-hover:text-[#FF5500] flex items-center gap-2">
                    <span>{cat.label}</span>
                    {cat.badge && (
                      <span className="text-[10px] font-black uppercase tracking-[0.05em] text-[#0D0D0D] bg-[#FFD23F] px-1.5 py-0.5 border border-[#0D0D0D]">
                        {cat.badge}
                      </span>
                    )}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#0D0D0D] shrink-0" aria-hidden="true" />
                </Link>
              ))}
            </nav>
          )}

          {currentView === "collections" && (
            <nav className="flex flex-col divide-y divide-[#0D0D0D]/20">
              <Link
                href="/collections"
                onClick={onClose}
                className="w-full flex items-center justify-between py-3.5 text-left"
              >
                <span className="text-xs font-black uppercase tracking-[0.06em] text-[#FF5500]">
                  Toutes les collections
                </span>
                <ArrowRight className="w-4 h-4 text-[#FF5500]" aria-hidden="true" />
              </Link>

              {COLLECTIONS_LIST.map((col) => {
                const IconComponent =
                  (col.iconName && COLLECTION_ICONS[col.iconName]) || Layers;
                return (
                  <Link
                    key={col.id}
                    href={col.href}
                    onClick={onClose}
                    className="w-full flex items-center justify-between py-3.5 text-left group"
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-2">
                      <div className="w-9 h-9 bg-white border-2 border-[#0D0D0D] flex items-center justify-center shrink-0">
                        <IconComponent className="w-4 h-4 text-[#0D0D0D]" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-black uppercase text-sm text-[#0D0D0D] group-hover:text-[#FF5500]">
                          {col.label}
                        </div>
                        <p className="text-[11px] font-medium text-[#0D0D0D]/70 mt-0.5">
                          {col.tagline}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#0D0D0D] shrink-0" aria-hidden="true" />
                  </Link>
                );
              })}
            </nav>
          )}

          {currentView === "atelier" && (
            <nav className="flex flex-col divide-y divide-[#0D0D0D]/20">
              {WORKSHOP_PAGES.map((page) => (
                <Link
                  key={page.href}
                  href={page.href}
                  onClick={onClose}
                  className="w-full flex items-center justify-between py-3.5 text-left group"
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-black uppercase text-sm text-[#0D0D0D] group-hover:text-[#FF5500]">
                      {page.label}
                    </div>
                    <p className="text-[11px] font-medium text-[#0D0D0D]/70 mt-0.5">
                      {page.desc}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#0D0D0D] shrink-0" aria-hidden="true" />
                </Link>
              ))}
            </nav>
          )}
        </div>

        {/* Bas : Recherche & Boussole */}
        <div className="p-5 border-t-2 border-[#0D0D0D] shrink-0 space-y-2.5 bg-[#FFF8EC]">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSearch();
              }}
              className="flex-1 h-11 px-3 border-2 border-[#0D0D0D] bg-white hover:bg-[#FFD23F] text-[#0D0D0D] text-xs font-black uppercase tracking-[0.04em] flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>Recherche</span>
            </button>

            <Link
              href="/boussole-sensorielle"
              onClick={onClose}
              className="flex-1 h-11 px-3 border-2 border-[#0D0D0D] bg-[#FFD23F] hover:bg-[#0D0D0D] text-[#0D0D0D] hover:text-[#FFF8EC] text-xs font-black uppercase tracking-[0.04em] flex items-center justify-center gap-2 transition-colors"
            >
              <Compass className="w-4 h-4" aria-hidden="true" />
              <span>Boussole</span>
            </Link>
          </div>

          <p className="text-[10px] font-bold uppercase tracking-[0.06em] text-[#0D0D0D]/70 text-center">
            Atelier 3D · Comines (59)
          </p>
        </div>
      </div>
    </div>
  );
}
