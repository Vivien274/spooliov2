"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X, CheckCircle2, Loader2 } from "lucide-react";
import { NbButton, NbInput } from "@/components/ui/nb";

const SUBSCRIBED_KEY = "spoolio_newsletter_subscribed";
const HIDDEN_PREFIXES = [
  "/admin",
  "/panier",
  "/upsell",
  "/success",
  "/inscription-newsletter-spoolio",
  "/commande-sur-mesure",
];

export default function NewsletterSideTab() {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [alreadySubscribed, setAlreadySubscribed] = useState(false);
  const [hiddenDuringHero, setHiddenDuringHero] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    try {
      if (localStorage.getItem(SUBSCRIBED_KEY) === "true") {
        setAlreadySubscribed(true);
      }
    } catch {}
  }, []);

  // Sur la nouvelle home (#hero-couleurs), n'afficher l'onglet qu'une fois le hero dépassé
  useEffect(() => {
    if (!mounted) return;

    const checkHeroVisibility = () => {
      const heroEl = document.getElementById("hero-couleurs");
      if (!heroEl) {
        setHiddenDuringHero(pathname === "/");
        return false;
      }
      const rect = heroEl.getBoundingClientRect();
      setHiddenDuringHero(rect.bottom > 40);
      return true;
    };

    checkHeroVisibility();

    const observer = new MutationObserver(() => {
      checkHeroVisibility();
    });
    observer.observe(document.body, { childList: true, subtree: true });

    window.addEventListener("scroll", checkHeroVisibility, { passive: true });
    window.addEventListener("resize", checkHeroVisibility, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", checkHeroVisibility);
      window.removeEventListener("resize", checkHeroVisibility);
    };
  }, [mounted, pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  if (!mounted || alreadySubscribed) return null;
  if (!pathname || HIDDEN_PREFIXES.some((p) => pathname.startsWith(p))) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Indique une adresse e-mail valide.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          tag: "newsletter",
          tags: ["newsletter", "side-tab"],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Une erreur est survenue.");
      }

      setSubmitted(true);
      setEmail("");
      try {
        localStorage.setItem(SUBSCRIBED_KEY, "true");
      } catch {}
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Impossible de valider l'inscription."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCloseModal = () => {
    setIsOpen(false);
    if (submitted) {
      setAlreadySubscribed(true);
    }
  };

  return (
    <>
      {/* Sticky Left Vertical Black Tab */}
      <button
        type="button"
        onClick={() => {
          if (!hiddenDuringHero) setIsOpen(true);
        }}
        disabled={hiddenDuringHero}
        aria-label="Obtenir 10% de réduction en s'inscrivant à la newsletter"
        aria-hidden={hiddenDuringHero}
        tabIndex={hiddenDuringHero ? -1 : 0}
        style={{
          opacity: hiddenDuringHero ? 0 : 1,
          transform: hiddenDuringHero
            ? "translate3d(-100%, -50%, 0)"
            : "translate3d(0, -50%, 0)",
          visibility: hiddenDuringHero ? "hidden" : "visible",
          pointerEvents: hiddenDuringHero ? "none" : "auto",
          color: "#FFF8EC",
        }}
        className="no-invert fixed left-0 top-[calc(50%-36px)] z-40 bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] px-[6px] sm:px-2 py-3 transition-[background-color,padding-left,opacity,transform,visibility] duration-300 ease-out hover:pl-2 sm:hover:pl-2.5 flex items-center justify-center border-2 border-l-0 border-[#0D0D0D] select-none cursor-pointer font-be-vietnam"
      >
        <span
          className="text-[9px] font-black uppercase tracking-[0.12em] whitespace-nowrap leading-none"
          style={{
            writingMode: "vertical-rl",
            transform: "rotate(180deg)",
            color: "#FFF8EC",
          }}
        >
          10% de réduc ?
        </span>
      </button>

      {/* Neo-brutalist Cream Newsletter Modal */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[1200] bg-[#0D0D0D]/75 flex items-center justify-center p-4 font-be-vietnam"
          onClick={handleCloseModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="newsletter-tab-title"
            className="relative w-full max-w-md bg-[#FFF8EC] border-2 border-[#0D0D0D] p-6 sm:p-7 space-y-5 text-[#0D0D0D]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={handleCloseModal}
              aria-label="Fermer"
              className="absolute top-4 right-4 w-10 h-10 bg-white hover:bg-[#0D0D0D] text-[#0D0D0D] hover:text-[#FFF8EC] border-2 border-[#0D0D0D] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>

            <div className="space-y-2 pr-12">
              <span className="inline-block px-2.5 py-1 bg-[#FF5500] border-2 border-[#0D0D0D] text-[10px] font-black uppercase tracking-[0.08em] text-[#0D0D0D]">
                Club Spoolio
              </span>
              <h2
                id="newsletter-tab-title"
                className="text-2xl sm:text-3xl font-black uppercase tracking-[-0.025em] text-[#0D0D0D] leading-[1.0]"
              >
                -10% sur ta 1ʳᵉ commande
              </h2>
              <p className="text-xs sm:text-sm text-[#0D0D0D]/85 leading-relaxed font-medium">
                Rejoins l&apos;atelier pour recevoir ton code <strong className="text-[#0D0D0D]">-10%</strong> par e-mail, les avant-premières des nouveaux fidgets et nos drops en petite série.
              </p>
            </div>

            {submitted ? (
              <div className="bg-[#FFD23F] border-2 border-[#0D0D0D] p-4 flex items-start gap-3 text-[#0D0D0D]">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1 text-xs leading-relaxed">
                  <p className="font-black uppercase">Inscription confirmée</p>
                  <p className="font-semibold">
                    Vérifie ta boîte mail : ton code <strong>-10%</strong> t&apos;attend déjà pour ta commande.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-3">
                <NbInput
                  id="newsletter-side-email"
                  type="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="ton@email.fr"
                  label="Ton e-mail"
                  error={error}
                />

                <NbButton
                  type="submit"
                  variant="black"
                  size="md"
                  fullWidth
                  disabled={loading}
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <span>Recevoir mon code -10%</span>
                  )}
                </NbButton>

                <p className="text-[11px] font-semibold text-[#0D0D0D]/70 text-center">
                  Zéro spam, désinscription en 1 clic à tout moment.
                </p>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
