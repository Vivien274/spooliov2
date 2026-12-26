"use client";

import { useState } from "react";
import { ShieldAlert, ArrowRight, ArrowLeft, Loader2 } from "lucide-react";
import { NbButton, NbLinkButton, NbAlert } from "@/components/ui/nb";

interface AgeGateScreenProps {
  returnTo: string;
}

export default function AgeGateScreen({ returnTo }: AgeGateScreenProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirmAge = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/age-gate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returnTo }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Impossible de valider ton âge.");
      }
      window.location.assign(data.redirectTo || returnTo || "/pas-devant-mamie");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Une erreur est survenue.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col items-center justify-center px-4 py-12 selection:bg-[#0D0D0D] selection:text-[#FFF8EC]">
      <section
        aria-labelledby="age-gate-title"
        className="w-full max-w-lg bg-white border-2 border-[#0D0D0D] p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-center justify-between gap-3">
          <span
            className="no-invert inline-flex items-center gap-2 px-3 py-1 bg-[#0D0D0D] text-[#FFF8EC] text-xs font-black uppercase tracking-wider"
            style={{ color: "#FFF8EC" }}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-[#FF5500]" aria-hidden="true" />
            <span>Réservé aux majeurs · 18+</span>
          </span>
          <span className="text-xs font-black text-[#0D0D0D]/60 uppercase tracking-wider">
            Spoolio
          </span>
        </div>

        <div className="space-y-3">
          <h1
            id="age-gate-title"
            className="text-2xl sm:text-3xl font-black uppercase tracking-[-0.025em] text-[#0D0D0D] leading-tight"
          >
            Pas devant Mamie (18+)
          </h1>
          <p className="text-sm sm:text-base text-[#0D0D0D]/80 font-medium leading-relaxed">
            Cette section de la boutique contient des créations réservées à un public majeur (18 ans et plus).
            Confirme ton âge pour continuer.
          </p>
        </div>

        {error && <NbAlert variant="error">{error}</NbAlert>}

        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <NbButton
            type="button"
            variant="black"
            size="md"
            onClick={handleConfirmAge}
            disabled={submitting}
            className="flex-1"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Validation...</span>
              </>
            ) : (
              <>
                <span>Oui, j&apos;ai 18 ans ou plus</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </NbButton>

          <NbLinkButton href="/" variant="cream" size="md">
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Non, je ressors</span>
          </NbLinkButton>
        </div>

        <p className="text-xs text-[#0D0D0D]/70 leading-relaxed pt-3 border-t-2 border-[#0D0D0D]">
          En confirmant, un cookie technique de confirmation d&apos;âge est enregistré pour 30 jours. Aucune donnée de suivi publicitaire n&apos;est envoyée sur cet espace.
        </p>
      </section>
    </div>
  );
}
