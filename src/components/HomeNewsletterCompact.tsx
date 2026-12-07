"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";

export default function HomeNewsletterCompact() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Adresse email invalide.");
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
          tags: ["newsletter", "home-compact"],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Une erreur est survenue.");
      }
      setSubmitted(true);
      setEmail("");
      try {
        localStorage.setItem("spoolio_newsletter_subscribed", "true");
      } catch {}
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de valider l'inscription."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      aria-label="Inscription newsletter"
      className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 font-be-vietnam"
    >
      <div className="relative bg-[#FAF9F6] rounded-xl overflow-hidden flex flex-col sm:flex-row items-stretch">
        {/* Souche coupon -10% en vert pétard, clin d'œil au ticket Drop */}
        <div
          aria-hidden="true"
          className="no-invert relative bg-[#37F785] text-[#0D0D0D] px-6 py-4 sm:px-7 sm:py-6 flex sm:flex-col items-center justify-between sm:justify-center gap-1 shrink-0 border-b-2 sm:border-b-0 sm:border-r-2 border-dashed border-[#0D0D0D]/25 select-none"
        >
          {/* Encoches demi-circulaires de découpe sur desktop */}
          <span className="hidden sm:block absolute -right-[9px] -top-[9px] w-4 h-4 rounded-full bg-white pointer-events-none" />
          <span className="hidden sm:block absolute -right-[9px] -bottom-[9px] w-4 h-4 rounded-full bg-white pointer-events-none" />

          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#0D0D0D]/80">
            COUPON
          </span>
          <span className="font-be-vietnam font-black text-3xl sm:text-4xl leading-none tracking-[-0.04em] text-[#0D0D0D]">
            -10%
          </span>
        </div>

        {/* Contenu + formulaire sur une ligne */}
        <div className="flex-1 px-5 py-5 sm:px-8 sm:py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border border-t-0 sm:border-t sm:border-l-0 border-[#E4E4E0] rounded-b-xl sm:rounded-b-none sm:rounded-r-xl">
          <div className="min-w-0">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#FF5500] block mb-1">
              NEWSLETTER · CLUB SPOOLIO
            </span>
            <h2 className="font-be-vietnam font-extrabold text-lg sm:text-xl text-[#0D0D0D] tracking-tight leading-snug">
              Reçois -10% sur ta première commande et nos drops en avant-première.
            </h2>
          </div>

          <div className="w-full lg:w-auto lg:min-w-[360px] shrink-0">
            {submitted ? (
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#E4E4E0] text-[#0D0D0D] text-sm font-semibold">
                <CheckCircle2 className="w-4 h-4 text-[#0F8A43] shrink-0" aria-hidden="true" />
                <span>Inscription confirmée. Ton code arrive par email.</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ton@email.fr"
                    aria-label="Adresse email pour la newsletter Spoolio"
                    className="flex-1 h-11 px-3.5 rounded-xl bg-white border border-[#E4E4E0] focus:border-[#0D0D0D] text-sm text-[#0D0D0D] placeholder:text-zinc-400 focus:outline-none transition-colors min-w-0"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="no-invert h-11 px-5 rounded-xl bg-[#0D0D0D] hover:bg-[#FF5500] disabled:bg-zinc-400 text-white font-be-vietnam font-bold text-sm transition-colors inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <span>S&apos;inscrire</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>
                {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
