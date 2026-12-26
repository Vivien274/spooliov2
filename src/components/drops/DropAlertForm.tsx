"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, ArrowRight } from "lucide-react";

interface DropAlertFormProps {
  dropSlug: string;
  dropTitle?: string;
  className?: string;
  variant?: "light" | "dark";
}

export default function DropAlertForm({
  dropSlug,
  dropTitle,
  className = "",
  variant = "light",
}: DropAlertFormProps) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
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
          tag: "drop",
          tags: ["drop", `drop-${dropSlug}`],
          dropSlug,
          dropTitle,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Une erreur est survenue.");
      }

      setSubmitted(true);
      setEmail("");
    } catch (err: any) {
      setError(
        err.message ||
          "Impossible de valider l'inscription. Réessaie dans un instant."
      );
    } finally {
      setLoading(false);
    }
  };

  const isDark = variant === "dark";

  return (
    <div
      className={`border-2 border-[#0D0D0D] p-4 sm:p-5 font-be-vietnam ${
        isDark ? "no-invert bg-[#0D0D0D] text-[#FFF8EC]" : "bg-[#FFF8EC] text-[#0D0D0D]"
      } ${className}`}
    >
      {submitted ? (
        <div className="flex items-start gap-3 py-1 bg-[#FFD23F] border-2 border-[#0D0D0D] p-3 text-[#0D0D0D]">
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-black uppercase">
              C&apos;est noté ! Tu es sur la liste d&apos;attente.
            </p>
            <p className="text-xs font-semibold">
              Tu recevras un e-mail dès que la date de ce drop sera officiellement dévoilée.
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <span className="text-xs font-black uppercase tracking-[0.06em]">
              Alerte de sortie en avant-première
            </span>
            <span
              className={`text-[11px] font-bold ${
                isDark ? "text-[#FFF8EC]/75" : "text-[#0D0D0D]/70"
              }`}
            >
              Zéro spam · 1 clic pour te désinscrire
            </span>
          </div>

          <p
            className={`text-xs sm:text-sm leading-relaxed font-medium ${
              isDark ? "text-[#FFF8EC]/85" : "text-[#0D0D0D]/85"
            }`}
          >
            Reçois l&apos;annonce de la date et le lien du drop{" "}
            <strong>1h avant l&apos;ouverture officielle</strong>.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="ton@email.fr"
              aria-label="Ton adresse e-mail pour l'alerte drop"
              aria-invalid={error ? true : undefined}
              disabled={loading}
              className="nb-field flex-1 h-12 min-h-[48px] px-3.5 bg-white border-2 border-[#0D0D0D] text-[#0D0D0D] placeholder:text-[#0D0D0D]/50 text-base font-semibold"
            />

            <button
              type="submit"
              disabled={loading}
              className="no-invert inline-flex items-center justify-center gap-2 h-12 px-6 bg-[#0D0D0D] hover:bg-[#FF5500] disabled:opacity-50 text-[#FFF8EC] border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.06em] transition-colors cursor-pointer shrink-0"
              style={{ color: "#FFF8EC" }}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" style={{ color: "#FFF8EC" }} aria-hidden="true" />
                  <span style={{ color: "#FFF8EC" }}>Envoi...</span>
                </>
              ) : (
                <>
                  <span style={{ color: "#FFF8EC" }}>Me prévenir</span>
                  <ArrowRight className="w-4 h-4" style={{ color: "#FFF8EC" }} aria-hidden="true" />
                </>
              )}
            </button>
          </div>

          {error && (
            <p
              role="alert"
              className="text-xs font-black text-[#0D0D0D] bg-[#FFD23F] border-2 border-[#0D0D0D] px-2.5 py-1.5"
            >
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
