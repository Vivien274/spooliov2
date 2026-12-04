"use client";

import { useState } from "react";
import { Mail, ArrowRight, CheckCircle2, Loader2, Sparkles } from "lucide-react";

export default function HomeNewsletterBanner() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
          tags: ["newsletter", "home-banner"],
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
          : "Impossible de valider l'inscription. Réessaie dans un instant."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="w-full relative z-10 border-y border-orange-200 bg-gradient-to-r from-[#FFF5EE] via-[#FAF9F6] to-[#FFF5EE] overflow-hidden font-sans">
      {/* Subtle warm ambient glow */}
      <div className="absolute -left-24 top-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-[#FF5500]/10 blur-3xl pointer-events-none" />
      <div className="absolute -right-24 top-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />

      <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 py-7 sm:py-9 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* Left: Bold Light-Theme Title + Copy */}
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#FF5500] text-white flex items-center justify-center shrink-0 shadow-md shadow-[#FF5500]/25">
            <Mail className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-orange-200 text-[10px] font-mono font-black uppercase tracking-widest text-[#FF5500] shadow-2xs mb-1.5">
              <Sparkles className="w-3 h-3" />
              <span>Club Spoolio • -10% à l&apos;inscription</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black uppercase tracking-tight font-antonio text-[#121212] leading-tight">
              -10% sur ta commande dès l&apos;inscription.
            </h3>
            <p className="text-xs sm:text-sm text-zinc-700 mt-1 leading-relaxed font-medium max-w-xl">
              Rejoins la newsletter : reçois ton code de 10% de remise, nos nouveautés 3D en avant-première et nos futurs concours.
            </p>
          </div>
        </div>

        {/* Right: Prominent Form or Confirmation */}
        <div className="w-full lg:w-auto lg:min-w-[420px] shrink-0">
          {submitted ? (
            <div className="flex items-center gap-2.5 px-5 py-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold shadow-xs">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>Bienvenue au Club Spoolio ! Ton inscription est enregistrée.</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-1.5">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ton@email.fr"
                  aria-label="Adresse email pour la newsletter Club Spoolio"
                  className="flex-1 h-12 px-4 rounded-xl bg-white border-2 border-orange-200 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#FF5500] shadow-xs transition-colors"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="h-12 px-6 rounded-xl bg-[#FF5500] hover:bg-[#e04500] disabled:bg-zinc-400 text-white text-xs sm:text-sm font-extrabold uppercase tracking-wider transition-all shadow-md shadow-[#FF5500]/25 hover:scale-[1.01] inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>Rejoindre le club</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
              {error && <p className="text-xs text-rose-600 font-semibold">{error}</p>}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
