"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { X, ArrowRight, Pause, Play } from "lucide-react";
import { AnnouncementBannerConfig, DEFAULT_BANNER_CONFIG } from "@/app/api/announcement-banner/route";

export default function VacationBanner() {
  const [config, setConfig] = useState<AnnouncementBannerConfig>(DEFAULT_BANNER_CONFIG);
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  useEffect(() => {
    try {
      const isDismissed = sessionStorage.getItem("spoolio_vacation_banner_dismissed");
      if (isDismissed === "true") {
        setIsVisible(false);
        setLoading(false);
        return;
      }
    } catch {}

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
    } catch {}
  };

  if (loading || !isVisible || !config.enabled) return null;

  const totalChars = (config.badgeText?.length || 0) + (config.message?.length || 0) + (config.buttonText?.length || 0);
  const marqueeDuration = Math.max(14, Math.round(totalChars * 0.22));

  const renderBannerContent = (isDuplicate = false) => (
    <>
      {config.badgeText && (
        <span className="inline-flex items-center px-2 py-0.5 bg-[#FFD23F] text-[#0D0D0D] text-[10px] font-black uppercase tracking-wider shrink-0">
          {config.badgeText}
        </span>
      )}

      <p className="leading-tight font-be-vietnam font-bold tracking-wide text-[#FFF8EC]" style={{ color: "#FFF8EC" }}>
        {config.message}
      </p>

      {config.buttonText && config.buttonLink && (
        <Link
          href={config.buttonLink}
          tabIndex={isDuplicate ? -1 : undefined}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#FFF8EC] text-[#0D0D0D] font-black uppercase text-[10px] hover:bg-[#FF5500] transition-colors shrink-0 ml-1"
          style={{ color: "#0D0D0D" }}
        >
          <span>{config.buttonText}</span>
          <ArrowRight className="w-3 h-3" aria-hidden="true" />
        </Link>
      )}
    </>
  );

  return (
    <div
      className="no-invert w-full bg-[#0D0D0D] text-[#FFF8EC] py-2 px-3 sm:px-6 relative z-50 border-b-2 border-[#0D0D0D] flex items-center justify-between gap-2 text-[11px] sm:text-xs font-bold"
      style={{ color: "#FFF8EC" }}
    >
      <div className="flex sm:hidden flex-1 min-w-0 overflow-hidden">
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

      <div className="hidden sm:flex mx-auto items-center justify-center gap-2.5 text-center flex-1 min-w-0">
        {renderBannerContent(false)}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => setIsPaused((prev) => !prev)}
          className="sm:hidden motion-reduce:hidden p-1 hover:bg-[#FFF8EC]/20 transition-colors text-[#FFF8EC] cursor-pointer"
          aria-label={isPaused ? "Reprendre le défilement du bandeau" : "Mettre en pause le défilement du bandeau"}
          title={isPaused ? "Reprendre le défilement" : "Mettre en pause"}
        >
          {isPaused ? <Play className="w-3 h-3" aria-hidden="true" /> : <Pause className="w-3 h-3" aria-hidden="true" />}
        </button>

        {config.dismissible && (
          <button
            type="button"
            onClick={handleDismiss}
            className="p-0.5 sm:p-1 hover:bg-[#FFF8EC]/20 transition-colors text-[#FFF8EC] shrink-0 cursor-pointer"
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
