"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const COOKIE_NAME = "spoolio_newsletter_dismissed";
const STORAGE_KEY = "spoolio_newsletter_dismissed";
const REFUSAL_DAYS = 30; // Masqué 30 jours en cas de refus / fermeture
const ACCEPTED_DAYS = 90; // Masqué 90 jours en cas d'inscription

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp("(?:^|; )" + name.replace(/([.$?*|{}()[\]\\/+^])/g, "\\$1") + "=([^;]*)"));
  return match ? decodeURIComponent(match[1]) : null;
}

function setCookie(name: string, value: string, days: number) {
  if (typeof document === "undefined") return;
  const maxAge = days * 24 * 60 * 60;
  document.cookie = `${name}=${encodeURIComponent(value)}; max-age=${maxAge}; path=/; SameSite=Lax`;
}

function isNewsletterDismissed(): boolean {
  if (typeof window === "undefined") return true;

  // 1. Vérification par Cookie
  const cookieVal = getCookie(COOKIE_NAME);
  if (cookieVal) return true;

  // 2. Vérification par localStorage avec expiration
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data.expiresAt && Date.now() < data.expiresAt) {
        return true;
      }
      // Expiré, on nettoie
      localStorage.removeItem(STORAGE_KEY);
    }
    // Nettoyage de l'ancienne clé legacy si présente
    if (localStorage.getItem("spoolio_newsletter_popup_dismissed") === "true") {
      return true;
    }
  } catch (e) {
    // Fallback simple
    if (localStorage.getItem(STORAGE_KEY)) return true;
  }

  return false;
}

function saveNewsletterDismissed(status: "refused" | "subscribed") {
  const days = status === "subscribed" ? ACCEPTED_DAYS : REFUSAL_DAYS;
  setCookie(COOKIE_NAME, status, days);
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        status,
        dismissedAt: Date.now(),
        expiresAt: Date.now() + days * 24 * 60 * 60 * 1000,
      })
    );
  } catch (e) {}
}

export default function NewsletterPopup() {
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const pathname = usePathname();

  const handleDismiss = useCallback((status: "refused" | "subscribed" = "refused") => {
    saveNewsletterDismissed(status);
    setIsVisible(false);
  }, []);

  useEffect(() => {
    // Ne pas afficher sur les pages d'inscription, admin, checkout ou commande réussie
    if (
      !pathname ||
      pathname === "/inscription-newsletter-spoolio" ||
      pathname.startsWith("/admin") ||
      pathname.startsWith("/checkout") ||
      pathname === "/success"
    ) {
      return;
    }

    // Vérifier si déjà masqué (cookie ou localStorage actif)
    if (isNewsletterDismissed()) {
      return;
    }

    // Déclencheur après 8 secondes
    const timer = setTimeout(() => {
      if (!isNewsletterDismissed()) {
        setIsVisible(true);
      }
    }, 8000);

    // Déclencheur sur scroll (> 35% de la page)
    const handleScroll = () => {
      const scrolled = window.scrollY;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll > 0 && scrolled / maxScroll > 0.35) {
        if (!isNewsletterDismissed()) {
          setIsVisible(true);
        }
        window.removeEventListener("scroll", handleScroll);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", handleScroll);
    };
  }, [pathname]);

  // Bloquer le scroll d'arrière-plan quand ouvert & écoute de la touche Échap
  useEffect(() => {
    if (isVisible) {
      document.body.style.overflow = "hidden";
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          handleDismiss("refused");
        }
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = "";
        window.removeEventListener("keydown", handleKeyDown);
      };
    } else {
      document.body.style.overflow = "";
    }
  }, [isVisible, handleDismiss]);

  if (!isVisible) return null;

  return (
    <div
      className="fixed inset-0 z-[99998] flex items-center justify-center p-4 sm:p-6 font-be-vietnam select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Club Spoolio -10%"
    >
      {/* Voile plat sans flou */}
      <div
        onClick={() => handleDismiss("refused")}
        className="fixed inset-0 bg-[#0D0D0D]/75 cursor-pointer"
        aria-hidden="true"
      />

      {/* Fenêtre néo-brutaliste crème */}
      <div className="relative w-full max-w-md bg-[#FFF8EC] border-2 border-[#0D0D0D] p-6 sm:p-8 z-10 text-[#0D0D0D] flex flex-col gap-5">
        <button
          type="button"
          onClick={() => handleDismiss("refused")}
          className="absolute top-4 right-4 w-10 h-10 border-2 border-[#0D0D0D] bg-white hover:bg-[#0D0D0D] text-[#0D0D0D] hover:text-[#FFF8EC] flex items-center justify-center transition-colors cursor-pointer"
          title="Fermer"
          aria-label="Fermer"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="space-y-2 pr-12">
          <span className="inline-block px-2.5 py-1 bg-[#FF5500] border-2 border-[#0D0D0D] text-[10px] font-black uppercase tracking-[0.08em] text-[#0D0D0D]">
            -10 % · Club Spoolio
          </span>
          <h3 className="text-2xl sm:text-3xl font-black text-[#0D0D0D] uppercase tracking-[-0.025em] leading-[1.0]">
            Rejoins l&apos;atelier
          </h3>
        </div>

        <p className="text-xs sm:text-sm text-[#0D0D0D]/85 leading-relaxed font-medium">
          Découvre nos nouvelles créations 3D en avant-première, reçois des réductions réservées aux membres et participe à nos futurs concours.
        </p>

        <div className="flex flex-col gap-2.5">
          <Link
            href="/inscription-newsletter-spoolio"
            onClick={() => handleDismiss("subscribed")}
            className="w-full h-12 px-6 bg-[#FF5500] hover:bg-[#0D0D0D] text-[#0D0D0D] hover:text-[#FFF8EC] border-2 border-[#0D0D0D] transition-colors font-black uppercase tracking-[0.05em] flex items-center justify-center text-xs sm:text-sm cursor-pointer"
          >
            Rejoindre le club
          </Link>
          <button
            type="button"
            onClick={() => handleDismiss("refused")}
            className="w-full py-2 text-xs text-[#0D0D0D]/70 hover:text-[#0D0D0D] font-bold underline underline-offset-4 transition-colors cursor-pointer text-center"
          >
            Non merci, une autre fois
          </button>
        </div>
      </div>
    </div>
  );
}

