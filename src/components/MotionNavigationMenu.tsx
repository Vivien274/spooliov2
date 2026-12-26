"use client";

import { useRef, useEffect } from "react";
import Link from "next/link";
import { ChevronDown, ArrowRight } from "lucide-react";
import {
  MAIN_NAV_ITEMS,
  SHOP_UNIVERSES,
  COLLECTIONS_LIST,
  WORKSHOP_PAGES,
} from "@/config/navigationConfig";

export type DesktopMenuTab = "boutique" | "collections" | "atelier" | null;

interface MotionNavigationMenuProps {
  isDark?: boolean;
  isOnOrange?: boolean;
  activeTab?: DesktopMenuTab;
  onActiveTabChange?: (tab: DesktopMenuTab) => void;
  onCancelClose?: () => void;
  onScheduleClose?: () => void;
}

export default function MotionNavigationMenu({
  isDark = false,
  activeTab = null,
  onActiveTabChange,
  onCancelClose,
  onScheduleClose,
}: MotionNavigationMenuProps) {
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const openTab = (id: DesktopMenuTab) => {
    onCancelClose?.();
    onActiveTabChange?.(id);
  };

  const closeMenu = () => {
    onCancelClose?.();
    onActiveTabChange?.(null);
  };

  useEffect(() => {
    if (!activeTab) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        const prevTab = activeTab;
        onCancelClose?.();
        onActiveTabChange?.(null);
        if (prevTab && triggerRefs.current[prevTab]) {
          triggerRefs.current[prevTab]?.focus();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeTab, onActiveTabChange, onCancelClose]);

  const textColor = isDark && !activeTab ? "text-white" : "text-[#0D0D0D]";

  return (
    <nav
      aria-label="Navigation principale"
      className="hidden md:flex items-center gap-1 lg:gap-2 xl:gap-3 h-full font-be-vietnam"
    >
      {MAIN_NAV_ITEMS.map((item) => {
        const isDropdown = item.hasDropdown;
        const tabId = isDropdown ? (item.id as DesktopMenuTab) : null;
        const isOpen = Boolean(tabId && activeTab === tabId);

        if (!isDropdown) {
          return (
            <Link
              key={item.id}
              href={item.href}
              onMouseEnter={() => {
                onScheduleClose?.();
              }}
              onFocus={() => {
                if (activeTab) closeMenu();
              }}
              className={`relative h-full inline-flex items-center px-2 lg:px-2.5 text-[11px] xl:text-xs font-black uppercase tracking-[0.06em] whitespace-nowrap transition-colors focus-visible:outline-[3px] focus-visible:outline-[#FF5500] focus-visible:outline-offset-2 ${textColor} hover:text-[#FF5500]`}
              style={isDark && !activeTab ? { color: "#ffffff" } : undefined}
            >
              <span>{item.label}</span>
            </Link>
          );
        }

        return (
          <button
            key={item.id}
            ref={(el) => {
              if (tabId) triggerRefs.current[tabId] = el;
            }}
            type="button"
            aria-expanded={isOpen}
            aria-haspopup="true"
            aria-controls={`desktop-mega-panel-${item.id}`}
            onMouseEnter={() => openTab(tabId)}
            onClick={() => openTab(isOpen ? null : tabId)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                openTab(tabId);
                requestAnimationFrame(() => {
                  const panel = document.getElementById(`desktop-mega-panel-${item.id}`);
                  const firstLink = panel?.querySelector<HTMLElement>("a, button");
                  firstLink?.focus();
                });
              }
            }}
            className={`relative h-full inline-flex items-center gap-1 px-2 lg:px-2.5 text-[11px] xl:text-xs font-black uppercase tracking-[0.06em] whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-[3px] focus-visible:outline-[#FF5500] focus-visible:outline-offset-2 ${textColor} hover:text-[#FF5500]`}
            style={isDark && !activeTab ? { color: "#ffffff" } : undefined}
          >
            <span>{item.label}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-150 ${
                isOpen ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
            {isOpen && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-1 right-1 h-[4px] bg-[#0D0D0D]"
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}

interface DesktopMegaMenuPanelProps {
  activeTab: DesktopMenuTab;
  onClose: () => void;
  onMouseEnter: () => void;
}

export function DesktopMegaMenuPanel({
  activeTab,
  onClose,
  onMouseEnter,
}: DesktopMegaMenuPanelProps) {
  if (!activeTab) return null;

  return (
    <div
      id={`desktop-mega-panel-${activeTab}`}
      onMouseEnter={onMouseEnter}
      className="hidden md:block w-full bg-[#FFF8EC] border-t-2 border-b-2 border-[#0D0D0D] text-[#0D0D0D] font-be-vietnam"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-8">
        {/* BOUTIQUE : 4 colonnes par univers + ligne finale */}
        {activeTab === "boutique" && (
          <div className="space-y-8">
            <div className="grid grid-cols-4 gap-8">
              {SHOP_UNIVERSES.map((univers) => (
                <div key={univers.id} className="flex flex-col gap-3">
                  <Link
                    href={univers.href}
                    onClick={onClose}
                    className="pb-2.5 border-b-2 border-[#0D0D0D] font-be-vietnam font-black uppercase text-sm tracking-[0.04em] text-[#0D0D0D] hover:text-[#FF5500] transition-colors focus-visible:outline-[3px] focus-visible:outline-[#FF5500]"
                  >
                    {univers.label}
                  </Link>
                  <ul className="space-y-2">
                    {univers.categories.map((cat) => (
                      <li key={cat.href}>
                        <Link
                          href={cat.href}
                          onClick={onClose}
                          className="block py-0.5 text-sm font-semibold text-[#0D0D0D] hover:text-[#FF5500] transition-colors focus-visible:outline-[3px] focus-visible:outline-[#FF5500]"
                        >
                          {cat.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Dernière ligne : Créateur de clicker, Boussole sensorielle et bouton noir Tout le catalogue */}
            <div className="pt-6 border-t-2 border-[#0D0D0D] flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-6">
                <Link
                  href="/createur-cliqueur"
                  onClick={onClose}
                  className="text-sm font-black uppercase tracking-[0.04em] text-[#0D0D0D] hover:text-[#FF5500] transition-colors focus-visible:outline-[3px] focus-visible:outline-[#FF5500]"
                >
                  Créateur de clicker
                </Link>
                <span aria-hidden="true" className="text-[#0D0D0D]/35 font-black">
                  /
                </span>
                <Link
                  href="/boussole-sensorielle"
                  onClick={onClose}
                  className="text-sm font-black uppercase tracking-[0.04em] text-[#0D0D0D] hover:text-[#FF5500] transition-colors focus-visible:outline-[3px] focus-visible:outline-[#FF5500]"
                >
                  Boussole sensorielle
                </Link>
              </div>

              <Link
                href="/boutique"
                onClick={onClose}
                className="no-invert inline-flex items-center gap-2 h-11 px-6 bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.06em] transition-colors focus-visible:outline-[3px] focus-visible:outline-[#FF5500] focus-visible:outline-offset-2"
                style={{ color: "#FFF8EC" }}
              >
                <span style={{ color: "#FFF8EC" }}>Tout le catalogue</span>
                <ArrowRight className="w-4 h-4" style={{ color: "#FFF8EC" }} aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}

        {/* COLLECTIONS : simple liste de noms sur 2 ou 3 colonnes, sans cadres, descriptions ni compteur */}
        {activeTab === "collections" && (
          <div className="space-y-6">
            <ul className="grid grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-3">
              {COLLECTIONS_LIST.map((col) => (
                <li key={col.id}>
                  <Link
                    href={col.href}
                    onClick={onClose}
                    className="inline-block py-1 text-base font-black uppercase tracking-[-0.01em] text-[#0D0D0D] hover:text-[#FF5500] transition-colors focus-visible:outline-[3px] focus-visible:outline-[#FF5500]"
                  >
                    {col.label}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="pt-5 border-t-2 border-[#0D0D0D]">
              <Link
                href="/collections"
                onClick={onClose}
                className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D] hover:text-[#FF5500] transition-colors focus-visible:outline-[3px] focus-visible:outline-[#FF5500]"
              >
                <span>Toutes les collections</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}

        {/* L'ATELIER : même principe, simple liste de noms sur 2 ou 3 colonnes */}
        {activeTab === "atelier" && (
          <ul className="grid grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-3">
            {WORKSHOP_PAGES.map((page) => (
              <li key={page.href}>
                <Link
                  href={page.href}
                  onClick={onClose}
                  className="inline-block py-1 text-base font-black uppercase tracking-[-0.01em] text-[#0D0D0D] hover:text-[#FF5500] transition-colors focus-visible:outline-[3px] focus-visible:outline-[#FF5500]"
                >
                  {page.label}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
