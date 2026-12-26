"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, X, ChevronDown, ArrowRight } from "lucide-react";
import {
  SHOP_UNIVERSES,
  COLLECTIONS_LIST,
  WORKSHOP_PAGES,
} from "@/config/navigationConfig";

interface MobileMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSearch: () => void;
  theme: "dark" | "light";
  toggleTheme: () => void;
  t: (key: string) => string;
}

type AccordionKey = "boutique" | "collections" | "atelier" | null;

export default function MobileMenuDrawer({
  isOpen,
  onClose,
  onOpenSearch,
}: MobileMenuDrawerProps) {
  const [openSection, setOpenSection] = useState<AccordionKey>(null);

  useEffect(() => {
    if (!isOpen) {
      setOpenSection(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const toggleSection = (key: AccordionKey) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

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
        className="fixed inset-0 bg-[#0D0D0D]/75"
        aria-hidden="true"
      />

      {/* Panneau crème pleine hauteur */}
      <div className="relative w-full max-w-[390px] h-full bg-[#FFF8EC] border-r-2 border-[#0D0D0D] flex flex-col justify-between z-10 text-[#0D0D0D]">
        {/* En-tête */}
        <div className="flex items-center justify-between px-5 h-16 border-b-2 border-[#0D0D0D] shrink-0 bg-[#FFF8EC]">
          <Link href="/" onClick={onClose} className="flex items-center">
            <Image
              src="/images/logo-spoolio-eyes.png"
              alt="Spoolio"
              width={100}
              height={30}
              className="h-7 w-auto object-contain"
            />
          </Link>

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

        {/* Grandes lignes séparées par un trait, sous-menus en volets */}
        <nav
          aria-label="Navigation mobile"
          className="flex-1 overflow-y-auto px-5 divide-y-2 divide-[#0D0D0D]"
        >
          {/* Volet Boutique */}
          <div>
            <button
              type="button"
              onClick={() => toggleSection("boutique")}
              aria-expanded={openSection === "boutique"}
              aria-controls="mobile-panel-boutique"
              className="w-full flex items-center justify-between py-4 text-left cursor-pointer"
            >
              <span className="font-black uppercase text-xl tracking-[-0.02em] text-[#0D0D0D]">
                Boutique
              </span>
              <ChevronDown
                className={`w-5 h-5 text-[#0D0D0D] transition-transform duration-150 ${
                  openSection === "boutique" ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {openSection === "boutique" && (
              <div id="mobile-panel-boutique" className="pb-5 space-y-5">
                {SHOP_UNIVERSES.map((univers) => (
                  <div key={univers.id} className="space-y-1.5">
                    <Link
                      href={univers.href}
                      onClick={onClose}
                      className="block font-black uppercase text-xs tracking-[0.06em] text-[#0D0D0D] hover:text-[#FF5500] pb-1 border-b border-[#0D0D0D]/30"
                    >
                      {univers.label}
                    </Link>
                    <ul className="space-y-1 pl-1">
                      {univers.categories.map((cat) => (
                        <li key={cat.href}>
                          <Link
                            href={cat.href}
                            onClick={onClose}
                            className="block py-1 text-sm font-semibold text-[#0D0D0D] hover:text-[#FF5500]"
                          >
                            {cat.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}

                <div className="pt-3 border-t-2 border-[#0D0D0D] space-y-2.5">
                  <Link
                    href="/createur-cliqueur"
                    onClick={onClose}
                    className="block py-1 text-sm font-black uppercase text-[#0D0D0D] hover:text-[#FF5500]"
                  >
                    Créateur de clicker
                  </Link>
                  <Link
                    href="/boussole-sensorielle"
                    onClick={onClose}
                    className="block py-1 text-sm font-black uppercase text-[#0D0D0D] hover:text-[#FF5500]"
                  >
                    Boussole sensorielle
                  </Link>
                  <Link
                    href="/boutique"
                    onClick={onClose}
                    className="no-invert mt-2 w-full h-12 px-5 bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.06em] flex items-center justify-between"
                    style={{ color: "#FFF8EC" }}
                  >
                    <span style={{ color: "#FFF8EC" }}>Tout le catalogue</span>
                    <ArrowRight className="w-4 h-4" style={{ color: "#FFF8EC" }} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* Entrées directes */}
          <Link
            href="/drops"
            onClick={onClose}
            className="w-full flex items-center justify-between py-4 text-left"
          >
            <span className="font-black uppercase text-xl tracking-[-0.02em] text-[#0D0D0D]">
              Drops
            </span>
            <ArrowRight className="w-4 h-4 text-[#0D0D0D]" aria-hidden="true" />
          </Link>

          <Link
            href="/nouveautes"
            onClick={onClose}
            className="w-full flex items-center justify-between py-4 text-left"
          >
            <span className="font-black uppercase text-xl tracking-[-0.02em] text-[#0D0D0D]">
              Nouveautés
            </span>
            <ArrowRight className="w-4 h-4 text-[#0D0D0D]" aria-hidden="true" />
          </Link>

          <Link
            href="/blind-bags"
            onClick={onClose}
            className="w-full flex items-center justify-between py-4 text-left"
          >
            <span className="font-black uppercase text-xl tracking-[-0.02em] text-[#0D0D0D]">
              Blind Bags
            </span>
            <ArrowRight className="w-4 h-4 text-[#0D0D0D]" aria-hidden="true" />
          </Link>

          {/* Volet Collections */}
          <div>
            <button
              type="button"
              onClick={() => toggleSection("collections")}
              aria-expanded={openSection === "collections"}
              aria-controls="mobile-panel-collections"
              className="w-full flex items-center justify-between py-4 text-left cursor-pointer"
            >
              <span className="font-black uppercase text-xl tracking-[-0.02em] text-[#0D0D0D]">
                Collections
              </span>
              <ChevronDown
                className={`w-5 h-5 text-[#0D0D0D] transition-transform duration-150 ${
                  openSection === "collections" ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {openSection === "collections" && (
              <ul id="mobile-panel-collections" className="pb-4 space-y-1.5">
                {COLLECTIONS_LIST.map((col) => (
                  <li key={col.id}>
                    <Link
                      href={col.href}
                      onClick={onClose}
                      className="block py-1.5 text-sm font-black uppercase text-[#0D0D0D] hover:text-[#FF5500]"
                    >
                      {col.label}
                    </Link>
                  </li>
                ))}
                <li className="pt-2">
                  <Link
                    href="/collections"
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 text-xs font-black uppercase text-[#FF5500]"
                  >
                    <span>Toutes les collections</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </li>
              </ul>
            )}
          </div>

          {/* Volet L'Atelier */}
          <div>
            <button
              type="button"
              onClick={() => toggleSection("atelier")}
              aria-expanded={openSection === "atelier"}
              aria-controls="mobile-panel-atelier"
              className="w-full flex items-center justify-between py-4 text-left cursor-pointer"
            >
              <span className="font-black uppercase text-xl tracking-[-0.02em] text-[#0D0D0D]">
                L&apos;Atelier
              </span>
              <ChevronDown
                className={`w-5 h-5 text-[#0D0D0D] transition-transform duration-150 ${
                  openSection === "atelier" ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {openSection === "atelier" && (
              <ul id="mobile-panel-atelier" className="pb-4 space-y-1.5">
                {WORKSHOP_PAGES.map((page) => (
                  <li key={page.href}>
                    <Link
                      href={page.href}
                      onClick={onClose}
                      className="block py-1.5 text-sm font-black uppercase text-[#0D0D0D] hover:text-[#FF5500]"
                    >
                      {page.label}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </nav>

        {/* Bas : Recherche */}
        <div className="p-5 border-t-2 border-[#0D0D0D] shrink-0 bg-[#FFF8EC]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSearch();
            }}
            className="w-full h-12 px-4 border-2 border-[#0D0D0D] bg-white hover:bg-[#FFD23F] text-[#0D0D0D] text-xs font-black uppercase tracking-[0.05em] flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>Rechercher un objet</span>
          </button>
        </div>
      </div>
    </div>
  );
}
