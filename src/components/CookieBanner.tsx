"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { NbButton } from "@/components/ui/nb";

export default function CookieBanner() {
  const [isVisible, setIsVisible] = useState<boolean>(false);

  useEffect(() => {
    const consent = localStorage.getItem("spoolio_cookies_consent");
    if (!consent) {
      const timer = setTimeout(() => {
        setIsVisible(true);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem("spoolio_cookies_consent", "accepted");
    setIsVisible(false);
  };

  const handleDecline = () => {
    localStorage.setItem("spoolio_cookies_consent", "declined");
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:bottom-6 md:max-w-md z-[9999] font-be-vietnam">
      <div className="bg-[#FFF8EC] border-2 border-[#0D0D0D] p-5 md:p-6 flex flex-col gap-4 text-[#0D0D0D]">
        <h4 className="text-sm font-black text-[#0D0D0D] uppercase tracking-[0.06em]">
          Respect de la vie privée
        </h4>

        <p className="text-xs text-[#0D0D0D]/85 leading-relaxed font-semibold">
          Chez Spoolio, on utilise des cookies pour améliorer ton expérience de navigation, analyser le trafic de l&apos;atelier et sécuriser tes paiements. Rien de louche, promis ! Tu peux en savoir plus sur notre{" "}
          <Link href="/cookies" className="text-[#0D0D0D] underline underline-offset-2 font-black hover:text-[#FF5500]">
            politique de cookies
          </Link>
          .
        </p>

        <div className="flex items-center justify-end gap-3 mt-1">
          <NbButton type="button" variant="white" size="sm" onClick={handleDecline}>
            Refuser
          </NbButton>
          <NbButton type="button" variant="black" size="sm" onClick={handleAccept}>
            Tout accepter
          </NbButton>
        </div>
      </div>
    </div>
  );
}
