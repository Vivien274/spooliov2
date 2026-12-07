"use client";

import Header from "@/components/Header";

const MARQUEE_TEXT = "Art Toys · Tactile & Focus · Objets & Déco · Tabletop · ";

export default function HeroManifeste() {
  return (
    <div className="w-full relative z-30">
      {/* Header en version claire au-dessus du hero noir, puis sticky clair au scroll */}
      <Header variant="home" />

      {/* Îlot sombre plein cadre (~90vh sur desktop) */}
      <section
        aria-label="Manifeste Spoolio"
        className="no-invert relative w-full bg-[#0D0D0D] text-white overflow-hidden h-[76svh] min-h-[600px] max-h-[700px] lg:h-auto lg:max-h-none lg:min-h-[90vh] flex flex-col justify-start lg:justify-center"
      >
        <div className="relative z-20 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-40 sm:pt-40 lg:pt-40 pb-6 lg:pb-16">
          <h1
            className="font-be-vietnam font-black uppercase text-white leading-[1.02] lg:leading-[0.98] tracking-[-0.04em] text-[clamp(62px,15.5vw,76px)] sm:text-[clamp(64px,9.5vw,160px)] select-none"
            style={{ textShadow: "0 0 24px rgba(0, 0, 0, 0.6)" }}
          >
            <span className="block">PAS UTILE.</span>
            <span className="block">TOTALLY</span>
            <span className="block text-[#37F785] mt-[0.06em] lg:mt-[0.03em]">GÉNIAL.</span>
          </h1>
        </div>

        {/* Objet détouré monumental, positionné en absolute et coupé par les bords droit et bas (mobile & desktop) */}
        <div className="absolute right-[-18%] bottom-[-14%] sm:right-[-14%] sm:bottom-[-14%] lg:right-[-16%] lg:bottom-[-24%] z-10 pointer-events-none select-none bg-transparent">
          <img
            src="/images/hero/hero-objet.webp"
            alt="Objet Spoolio imprimé en 3D"
            fetchPriority="high"
            className="w-[104vw] max-w-[460px] sm:w-[78vw] sm:max-w-[600px] lg:w-[70vw] lg:max-w-[1120px] h-auto object-contain bg-transparent [filter:drop-shadow(0_20px_30px_rgba(0,0,0,0.75))]"
          />
        </div>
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
