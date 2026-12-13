"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Palmtree, X, ArrowRight, Pause, Play } from "lucide-react";
import { AnnouncementBannerConfig, DEFAULT_BANNER_CONFIG } from "@/app/api/announcement-banner/route";

export default function VacationBanner() {
  const [config, setConfig] = useState<AnnouncementBannerConfig>(DEFAULT_BANNER_CONFIG);
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  useEffect(() => {
    // Check local dismissal status first
    try {
      const isDismissed = sessionStorage.getItem("spoolio_vacation_banner_dismissed");
      if (isDismissed === "true") {
        setIsVisible(false);
        setLoading(false);
        return;
      }
    } catch (e) {}

    // Fetch dynamic banner configuration from server
    const fetchConfig = async () => {
      try {
        const res = await fetch("/api/announcement-banner", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (data.config) {
            setConfig(data.config);
            setIsVisible(Boolean(data.config.enabled));
          }
        }
      } catch (e) {
        console.warn("Could not fetch banner config, using defaults:", e);
      } finally {
        setLoading(false);
      }
    };

    fetchConfig();
  }, []);

  const handleDismiss = () => {
    setIsVisible(false);
    try {
      sessionStorage.setItem("spoolio_vacation_banner_dismissed", "true");
    } catch (e) {}
  };

  if (loading || !isVisible || !config.enabled) return null;

  const gradientClass = config.bgGradient || "from-[#12131c] via-[#1c1e2d] to-[#12131c]";
  const totalChars = (config.badgeText?.length || 0) + (config.message?.length || 0) + (config.buttonText?.length || 0);
  const marqueeDuration = Math.max(14, Math.round(totalChars * 0.22));

  const renderBannerContent = (isDuplicate = false) => (
    <>
      {config.badgeText && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-white text-[9px] sm:text-[10px] font-black uppercase tracking-wider shrink-0 shadow-xs">
          <Palmtree className="w-3 h-3 text-amber-200 shrink-0" aria-hidden="true" />
          <span>{config.badgeText}</span>
        </span>
      )}

      <p className="leading-tight font-sans tracking-wide text-white">
        {config.message}
      </p>

      {config.buttonText && config.buttonLink && (
        <Link
          href={config.buttonLink}
          tabIndex={isDuplicate ? -1 : undefined}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white text-gray-900 font-bold text-[10px] sm:text-xs hover:bg-amber-100 transition-colors shadow-xs shrink-0 ml-1"
        >
          <span>{config.buttonText}</span>
          <ArrowRight className="w-3 h-3" aria-hidden="true" />
        </Link>
      )}
    </>
  );

  return (
    <div
      className={`no-invert w-full bg-gradient-to-r ${gradientClass} text-white py-1.5 px-2.5 sm:px-6 relative z-50 border-b border-white/10 shadow-sm flex items-center justify-between gap-2 text-[11px] sm:text-xs font-medium transition-colors duration-300`}
    >
      {/* Mobile: défilement continu (marquee) pour lire tout le message sans troncature */}
      <div
        className="flex sm:hidden flex-1 min-w-0 overflow-hidden"
        style={{
          maskImage: "linear-gradient(to right, transparent 0%, black 3%, black 97%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 3%, black 97%, transparent 100%)",
        }}
      >
        <div
          className="animate-announcement-marquee items-center motion-reduce:w-full motion-reduce:justify-center"
          data-paused={isPaused ? "true" : "false"}
          style={{ animationDuration: `${marqueeDuration}s` }}
        >
          <div className="inline-flex items-center gap-2 pr-10 shrink-0 whitespace-nowrap motion-reduce:whitespace-normal motion-reduce:pr-0 motion-reduce:flex-wrap motion-reduce:justify-center">
            {renderBannerContent(false)}
          </div>
          <div
            aria-hidden="true"
            className="inline-flex items-center gap-2 pr-10 shrink-0 whitespace-nowrap motion-reduce:hidden"
          >
            {renderBannerContent(true)}
          </div>
        </div>
      </div>

      {/* Desktop: affichage statique centré */}
      <div className="hidden sm:flex mx-auto items-center justify-center gap-2.5 text-center flex-1 min-w-0">
        {renderBannerContent(false)}
      </div>

      {/* Contrôles (pause sur mobile + fermeture si activée) */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => setIsPaused((prev) => !prev)}
          className="sm:hidden motion-reduce:hidden p-1 rounded-full hover:bg-white/20 transition-colors text-white/80 hover:text-white cursor-pointer"
          aria-label={isPaused ? "Reprendre le défilement du bandeau" : "Mettre en pause le défilement du bandeau"}
          title={isPaused ? "Reprendre le défilement" : "Mettre en pause"}
        >
          {isPaused ? <Play className="w-3 h-3" aria-hidden="true" /> : <Pause className="w-3 h-3" aria-hidden="true" />}
        </button>

        {config.dismissible && (
          <button
            type="button"
            onClick={handleDismiss}
            className="p-0.5 sm:p-1 rounded-full hover:bg-white/20 transition-colors text-white/80 hover:text-white shrink-0 cursor-pointer"
            title="Masquer l'information"
            aria-label="Fermer le bandeau d'information"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
