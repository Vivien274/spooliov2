"use client";

import Header from "@/components/Header";
import {
  DEFAULT_HERO_MANIFESTE,
  HeroManifesteConfig,
  getHeroHorizontalAlignClass,
  getHeroVerticalAlignClasses,
  normalizeHeroManifesteConfig,
  splitLineWithHighlights,
} from "@/lib/heroManifesteConfig";

const MARQUEE_TEXT = "Art Toys · Tactile & Focus · Objets & Déco · Tabletop · ";

interface HeroManifesteProps {
  config?: HeroManifesteConfig;
}

export default function HeroManifeste({ config }: HeroManifesteProps) {
  const resolved = config ? normalizeHeroManifesteConfig(config) : DEFAULT_HERO_MANIFESTE;
  const lines = resolved.headline.split(/\r?\n/);
  const horizontalAlignClass = getHeroHorizontalAlignClass(resolved.horizontalAlign);
  const { sectionJustify, contentPadding } = getHeroVerticalAlignClasses(resolved.verticalAlign);

  const imageTransform =
    resolved.imageOffsetX !== 0 ||
    resolved.imageOffsetY !== 0 ||
    resolved.imageScale !== 100
      ? `translate(${resolved.imageOffsetX}%, ${resolved.imageOffsetY}%) scale(${resolved.imageScale / 100})`
      : undefined;

  return (
    <div className="w-full relative z-30">
      {/* Header en version claire au-dessus du hero noir, puis sticky clair au scroll */}
      <Header variant="home" />

      {/* Îlot sombre plein cadre (~90vh sur desktop) */}
      <section
        aria-label="Manifeste Spoolio"
        className={`no-invert relative w-full bg-[#0D0D0D] text-white overflow-hidden h-[76svh] min-h-[600px] max-h-[700px] lg:h-auto lg:max-h-none lg:min-h-[90vh] flex flex-col ${sectionJustify}`}
      >
        <div
          className={`relative z-20 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 ${contentPadding} ${horizontalAlignClass}`}
        >
          <h1
            className="font-be-vietnam font-black uppercase text-white leading-[1.02] lg:leading-[0.98] tracking-[-0.04em] text-[clamp(56px,14.5vw,76px)] sm:text-[clamp(64px,9.5vw,160px)] select-none"
            style={{ textShadow: "0 0 24px rgba(0, 0, 0, 0.6)" }}
          >
            {lines.map((line, lineIdx) => {
              const segments = splitLineWithHighlights(line, resolved.highlightedWords);
              const isLastLine = lines.length > 1 && lineIdx === lines.length - 1;
              return (
                <span
                  key={lineIdx}
                  className={`block ${isLastLine ? "mt-[0.06em] lg:mt-[0.03em]" : ""}`}
                >
                  {segments.map((seg, segIdx) =>
                    seg.highlighted ? (
                      <span key={segIdx} style={{ color: resolved.accentColor }}>
                        {seg.text}
                      </span>
                    ) : (
                      <span key={segIdx}>{seg.text}</span>
                    )
                  )}
                </span>
              );
            })}
          </h1>

          {resolved.subtitle?.trim() && (
            <p
              className={`mt-5 sm:mt-7 font-be-vietnam font-medium text-sm sm:text-base lg:text-lg text-white/75 tracking-[-0.01em] leading-relaxed max-w-xl ${
                resolved.horizontalAlign === "center"
                  ? "mx-auto"
                  : resolved.horizontalAlign === "right"
                  ? "ml-auto"
                  : ""
              }`}
              style={{ textShadow: "0 2px 14px rgba(0, 0, 0, 0.75)" }}
            >
              {resolved.subtitle}
            </p>
          )}
        </div>

        {/* Objet détouré monumental, positionné en absolute et coupé par les bords droit et bas (mobile & desktop) */}
        {resolved.imageUrl && (
          <div
            className="absolute right-[-18%] bottom-[-14%] sm:right-[-14%] sm:bottom-[-14%] lg:right-[-16%] lg:bottom-[-24%] z-10 pointer-events-none select-none bg-transparent"
            style={imageTransform ? { transform: imageTransform } : undefined}
          >
            <img
              src={resolved.imageUrl}
              alt={resolved.imageAlt}
              fetchPriority="high"
              className="w-[104vw] max-w-[460px] sm:w-[78vw] sm:max-w-[600px] lg:w-[70vw] lg:max-w-[1120px] h-auto object-contain bg-transparent [filter:drop-shadow(0_20px_30px_rgba(0,0,0,0.75))]"
            />
          </div>
        )}
      </section>

      {/* Bandeau défilant en CSS pur juste sous le hero */}
      <div
        aria-label="Univers Spoolio"
        className="relative z-20 w-full bg-[#FAF9F6] border-y border-[#E4E4E0] text-[#121212] py-4 sm:py-5 overflow-hidden select-none"
      >
        <div className="inline-flex w-max items-center motion-safe:animate-[marquee_28s_linear_infinite_reverse] motion-reduce:animate-none">
          <div className="inline-flex items-center shrink-0 whitespace-nowrap font-be-vietnam font-bold text-2xl sm:text-3xl lg:text-[40px] leading-none tracking-[-0.02em]">
            <span className="pr-3">{MARQUEE_TEXT}</span>
            <span className="pr-3">{MARQUEE_TEXT}</span>
            <span className="pr-3">{MARQUEE_TEXT}</span>
          </div>
          <div
            aria-hidden="true"
            className="inline-flex items-center shrink-0 whitespace-nowrap font-be-vietnam font-bold text-2xl sm:text-3xl lg:text-[40px] leading-none tracking-[-0.02em] motion-reduce:hidden"
          >
            <span className="pr-3">{MARQUEE_TEXT}</span>
            <span className="pr-3">{MARQUEE_TEXT}</span>
            <span className="pr-3">{MARQUEE_TEXT}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
