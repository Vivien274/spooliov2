"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { X, CheckCircle2, Loader2, Sparkles } from "lucide-react";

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
      setError("Merci d'indiquer une adresse email valide.");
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
        }}
        className="fixed left-0 top-[calc(50%-36px)] z-40 bg-[#121212] hover:bg-[#FF5500] text-white px-[5px] sm:px-2 py-3 shadow-[2px_4px_16px_rgba(0,0,0,0.18)] transition-[background-color,padding-left,opacity,transform,visibility] duration-300 ease-out hover:pl-2 sm:hover:pl-2.5 flex items-center justify-center border border-l-0 border-white/10 select-none cursor-pointer"
      >
        <span
          className="text-[9px] font-extrabold uppercase tracking-[0.12em] whitespace-nowrap font-sans leading-none"
          style={{
            writingMode: "vertical-rl",
            transform: "rotate(180deg)",
          }}
        >
          10% de réduc ?
        </span>
      </button>

      {/* Light-Theme Newsletter Modal */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[1200] bg-black/45 backdrop-blur-xs flex items-center justify-center p-4 font-sans"
          onClick={handleCloseModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="newsletter-tab-title"
            className="relative w-full max-w-md bg-white border border-[#E4E4E0] rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5 text-zinc-900"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={handleCloseModal}
              aria-label="Fermer"
              className="absolute top-4 right-4 w-8 h-8 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-600 hover:text-zinc-950 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-2 pr-8">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-50 border border-orange-200 text-[10px] font-mono font-black uppercase tracking-wider text-[#FF5500]">
                <Sparkles className="w-3 h-3" />
                <span>Club Spoolio</span>
              </span>
              <h2
                id="newsletter-tab-title"
                className="text-2xl font-black font-antonio uppercase tracking-tight text-zinc-950 leading-tight"
              >
                -10% sur ta 1ʳᵉ commande
              </h2>
              <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                Rejoins l&apos;atelier pour recevoir ton code <strong className="text-zinc-950">-10%</strong> par e-mail, les avant-premières des nouveaux fidgets et nos drops en petite série.
              </p>
            </div>

            {submitted ? (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3 text-emerald-900">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs leading-relaxed">
                  <p className="font-extrabold text-emerald-950">Inscription confirmée !</p>
                  <p>
                    Vérifie ta boîte mail : ton code <strong>-10%</strong> t&apos;attend déjà pour ta commande.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <input
                  type="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ton@email.fr"
                  aria-label="Ton adresse email"
                  className="w-full h-11 px-4 rounded-xl bg-[#FAF9F6] border border-[#E4E4E0] focus:bg-white focus:border-[#FF5500] text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none transition-colors"
                />

                {error && (
                  <p className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading || !email.trim()}
                  className="w-full h-11 rounded-xl bg-[#FF5500] hover:bg-[#e64600] disabled:opacity-50 text-white text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>Recevoir mon code -10%</span>
                  )}
                </button>

                <p className="text-[10px] text-zinc-400 text-center">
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
