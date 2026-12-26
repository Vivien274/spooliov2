"use client";

import { useEffect, useRef, useState } from "react";
import Header from "@/components/Header";
import type { HeroCouleursImage } from "@/lib/heroCouleursImages";

const FALLBACK_HERO_IMAGE: HeroCouleursImage = {
  id: "plante-yeux",
  url: "/images/hero/hero-objet.webp",
  alt: "Plante Spoolio à gros yeux imprimée en 3D",
  active: true,
};

const LAST_HERO_IMAGE_STORAGE_KEY = "spoolio_hero_couleurs_last_img";

interface HeroCouleursProps {
  images?: HeroCouleursImage[];
  bgColors?: string[];
}

/**
 * Ordre par défaut des fonds au défilement :
 * 0 : Orange #FF5500 (dès le chargement, sans flash crème)
 * 1 : Crème  #FFF8EC
 * 2 : Bleu ciel #7CC6FF
 */
const DEFAULT_BG_STEPS = ["#FF5500", "#FFF8EC", "#7CC6FF"] as const;

const SLOGAN_UNITS = [0, 1, 2];

/**
 * Deux yeux du logo Spoolio — chemins copiés tels quels depuis "Logo Spoolio - yeux.svg"
 */
function SpoolioEyesSeparator() {
  return (
    <svg
      viewBox="144 274 511 253"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="inline-block h-[0.68em] w-auto shrink-0 align-middle"
    >
      <path
        d="M269.722 526.2C246.042 526.2 224.762 521.4 205.882 511.8C187.002 502.2 172.122 488.28 161.242 470.04C150.362 451.8 144.922 429.88 144.922 404.28V396.6C144.922 371 150.362 349.08 161.242 330.84C172.122 312.6 187.002 298.68 205.882 289.08C224.762 279.48 246.042 274.68 269.722 274.68C293.402 274.68 314.682 279.48 333.562 289.08C352.442 298.68 367.322 312.6 378.202 330.84C389.082 349.08 394.522 371 394.522 396.6V404.28C394.522 429.88 389.082 451.8 378.202 470.04C367.322 488.28 352.442 502.2 333.562 511.8C314.682 521.4 293.402 526.2 269.722 526.2ZM269.722 472.44C288.282 472.44 303.642 466.52 315.802 454.68C327.962 442.52 334.042 425.24 334.042 402.84V398.04C334.042 375.64 327.962 358.52 315.802 346.68C303.962 334.52 288.602 328.44 269.722 328.44C251.162 328.44 235.802 334.52 223.642 346.68C211.482 358.52 205.402 375.64 205.402 398.04V402.84C205.402 425.24 211.482 442.52 223.642 454.68C235.802 466.52 251.162 472.44 269.722 472.44Z"
        fill="currentColor"
      />
      <path
        d="M529.659 526.2C505.979 526.2 484.699 521.4 465.819 511.8C446.939 502.2 432.059 488.28 421.179 470.04C410.299 451.8 404.859 429.88 404.859 404.28V396.6C404.859 371 410.299 349.08 421.179 330.84C432.059 312.6 446.939 298.68 465.819 289.08C484.699 279.48 505.979 274.68 529.659 274.68C553.339 274.68 574.619 279.48 593.499 289.08C612.379 298.68 627.259 312.6 638.139 330.84C649.019 349.08 654.459 371 654.459 396.6V404.28C654.459 429.88 649.019 451.8 638.139 470.04C627.259 488.28 612.379 502.2 593.499 511.8C574.619 521.4 553.339 526.2 529.659 526.2ZM529.659 472.44C548.219 472.44 563.579 466.52 575.739 454.68C587.899 442.52 593.979 425.24 593.979 402.84V398.04C593.979 375.64 587.899 358.52 575.739 346.68C563.899 334.52 548.539 328.44 529.659 328.44C511.099 328.44 495.739 334.52 483.579 346.68C471.419 358.52 465.339 375.64 465.339 398.04V402.84C465.339 425.24 471.419 442.52 483.579 454.68C495.739 466.52 511.099 472.44 529.659 472.44Z"
        fill="currentColor"
      />
      <path
        d="M487.031 344C503.565 344 517.804 356.793 524.301 375.219L492.391 393.641L526.301 413.219C521.2 435.262 505.553 451.312 487.031 451.312C464.371 451.312 446 427.289 446 397.656C446 368.023 464.371 344 487.031 344Z"
        fill="currentColor"
      />
      <path
        d="M227.031 344C243.565 344 257.804 356.793 264.301 375.219L232.391 393.641L266.301 413.219C261.2 435.262 245.553 451.312 227.031 451.312C204.371 451.312 186 427.289 186 397.656C186 368.023 204.371 344 227.031 344Z"
        fill="currentColor"
      />
    </svg>
  );
}

function SloganTrackHalf({ prefix }: { prefix: string }) {
  return (
    <div className="flex shrink-0 items-center gap-6 sm:gap-10 pr-6 sm:pr-10">
      {SLOGAN_UNITS.map((idx) => (
        <span key={`${prefix}-${idx}`} className="inline-flex items-center gap-6 sm:gap-10">
          <span>
            PAS UTILE. TOTALLY{" "}
            <span data-hero-genial={prefix === "l2a" && idx === 0 ? "true" : undefined}>
              GÉNIAL.
            </span>
          </span>
          <SpoolioEyesSeparator />
        </span>
      ))}
    </div>
  );
}

export default function HeroCouleurs({ images, bgColors }: HeroCouleursProps) {
  const bgSteps =
    bgColors && bgColors.length === 3 ? bgColors : [...DEFAULT_BG_STEPS];

  const activeImages =
    images && images.length > 0
      ? images.filter((img) => img.active !== false)
      : [FALLBACK_HERO_IMAGE];
  const pool = activeImages.length > 0 ? activeImages : [FALLBACK_HERO_IMAGE];

  const sectionRef = useRef<HTMLElement>(null);
  const track1Ref = useRef<HTMLDivElement>(null);
  const track2Ref = useRef<HTMLDivElement>(null);
  const marqueeWrapRef = useRef<HTMLDivElement>(null);
  const finalHeadingRef = useRef<HTMLHeadingElement>(null);
  const plantWrapRef = useRef<HTMLDivElement>(null);

  const [bgIndex, setBgIndex] = useState<number>(0);
  const activeBgColor = bgSteps[bgIndex] || bgSteps[0];
  const isOnOrange = activeBgColor.toUpperCase() === "#FF5500";
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const heroImgRef = useRef<HTMLImageElement>(null);
  // Ne jamais pré-rendre pool[0] (la plante) s'il y a plusieurs images,
  // sinon elle flashe pendant l'hydratation avant le tirage aléatoire.
  const [selectedImage, setSelectedImage] = useState<HeroCouleursImage | null>(
    pool.length <= 1 ? pool[0] : null
  );
  const [imageReady, setImageReady] = useState<boolean>(false);

  // Tirage aléatoire à chaque refresh (évite de retomber 2 fois de suite sur la même image)
  useEffect(() => {
    if (pool.length <= 1) {
      setSelectedImage(pool[0]);
      return;
    }

    let lastUrl: string | null = null;
    try {
      lastUrl = window.sessionStorage.getItem(LAST_HERO_IMAGE_STORAGE_KEY);
    } catch {
      lastUrl = null;
    }

    const candidates = pool.filter((img) => img.url !== lastUrl);
    const pickFrom = candidates.length > 0 ? candidates : pool;
    const chosen = pickFrom[Math.floor(Math.random() * pickFrom.length)];

    setImageReady(false);
    setSelectedImage(chosen);

    try {
      window.sessionStorage.setItem(LAST_HERO_IMAGE_STORAGE_KEY, chosen.url);
    } catch {
      // Ignore storage errors in private browsing
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Si l'image choisie est déjà en cache navigateur, l'afficher immédiatement
  useEffect(() => {
    if (!selectedImage) return;
    const img = heroImgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setImageReady(true);
    }
  }, [selectedImage]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(mq.matches);
    updatePreference();
    mq.addEventListener("change", updatePreference);
    return () => mq.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setBgIndex(0);
      if (finalHeadingRef.current) {
        finalHeadingRef.current.style.opacity = "1";
        finalHeadingRef.current.style.transform = "translate3d(0, 0, 0)";
      }
      if (plantWrapRef.current) {
        plantWrapRef.current.style.transform = "translate3d(0, 0, 0) scale(1)";
      }
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let lastScrollY = window.scrollY;
    let scrollVelocity = 0; // px/s bonus qui décroît en douceur, jamais négatif

    // Mesure exacte des demi-pistes et positionnement garanti de "GÉNIAL." en entier dès le chargement
    const measureInitialOffsets = () => {
      const track1 = track1Ref.current;
      const track2 = track2Ref.current;
      const half1 = (track1?.scrollWidth || 0) / 2;
      const half2 = (track2?.scrollWidth || 0) / 2;
      const unit1 = half1 / SLOGAN_UNITS.length;
      const vw = window.innerWidth;

      // Ligne 1 : "PAS UTILE." visible dès le chargement
      const start1 = vw < 768 ? unit1 * 0.02 : unit1 * 0.04;

      // Ligne 2 : mesure exacte du mot "GÉNIAL." pour le centrer intégralement dans le viewport
      let start2 = (half2 / SLOGAN_UNITS.length) * 0.5;
      if (track2 && half2 > 0) {
        const prevTransform = track2.style.transform;
        track2.style.transform = "translate3d(0px, 0, 0)";
        const genialEl = track2.querySelector<HTMLElement>('[data-hero-genial="true"]');
        if (genialEl) {
          const rect = genialEl.getBoundingClientRect();
          const targetLeft = Math.max(16, (vw - rect.width) / 2);
          const rawOffset = rect.left - targetLeft;
          start2 = ((rawOffset % half2) + half2) % half2;
        }
        track2.style.transform = prevTransform;
      }

      return { half1, half2, start1, start2 };
    };

    const initial = measureInitialOffsets();
    let offset1 = initial.start1;
    let offset2 = initial.start2;
    let half1 = initial.half1;
    let half2 = initial.half2;

    const onResize = () => {
      half1 = (track1Ref.current?.scrollWidth || 0) / 2;
      half2 = (track2Ref.current?.scrollWidth || 0) / 2;
    };

    const onScroll = () => {
      const currentY = window.scrollY;
      const deltaY = currentY - lastScrollY;
      lastScrollY = currentY;

      // Le scroll s'ajoute au mouvement et l'accélère, sans jamais inverser le sens
      if (deltaY !== 0) {
        scrollVelocity = Math.min(480, scrollVelocity + Math.abs(deltaY) * 2.4);
      }
    };

    const updateScrollStages = () => {
      const el = sectionRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const raw = -rect.top / scrollable;
      const p = Math.max(0, Math.min(1, raw));

      // 3 aplats francs : orange -> crème -> bleu ciel
      const nextBg = p < 0.36 ? 0 : p < 0.7 ? 1 : 2;
      setBgIndex((prev) => (prev === nextBg ? prev : nextBg));

      // Fondu propre des lignes d'arrière-plan avant la phase finale
      const marqueeOpacity =
        p < 0.64 ? 1 : p > 0.8 ? 0 : 1 - (p - 0.64) / 0.16;
      if (marqueeWrapRef.current) {
        marqueeWrapRef.current.style.opacity = marqueeOpacity.toFixed(3);
      }

      // Apparition et blocage du H1 géant en premier plan (au-dessus de la plante, yeux dégagés)
      const finalProgress =
        p < 0.66 ? 0 : p > 0.86 ? 1 : (p - 0.66) / 0.2;
      if (finalHeadingRef.current) {
        finalHeadingRef.current.style.opacity = finalProgress.toFixed(3);
        const yOffset = (1 - finalProgress) * 14;
        const scale = 0.97 + finalProgress * 0.03;
        finalHeadingRef.current.style.transform = `translate3d(0, ${yOffset.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
      }

      // Léger scale maîtrisé sur la plante (jamais sous le header ni sur le bas)
      if (plantWrapRef.current) {
        const plantScale = 1 + p * 0.025;
        plantWrapRef.current.style.transform = `translate3d(0, 0, 0) scale(${plantScale.toFixed(4)})`;
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      if (half1 === 0 || half2 === 0) {
        const remeasured = measureInitialOffsets();
        if (remeasured.half1 > 0 && remeasured.half2 > 0) {
          half1 = remeasured.half1;
          half2 = remeasured.half2;
          offset1 = remeasured.start1;
          offset2 = remeasured.start2;
        }
      }

      // Vitesse de base : ~30 px/s sur ordinateur, ~20 px/s sur mobile
      const baseSpeed = window.innerWidth < 768 ? 20 : 30;
      const totalSpeed = baseSpeed + scrollVelocity;

      // Amortissement fluide du boost de scroll (sans à-coup)
      scrollVelocity *= Math.exp(-5.5 * dt);
      if (scrollVelocity < 0.1) scrollVelocity = 0;

      if (half1 > 0 && track1Ref.current) {
        // Ligne 1 : glisse vers la gauche en boucle sans couture
        offset1 = (offset1 + totalSpeed * dt) % half1;
        track1Ref.current.style.transform = `translate3d(${(-offset1).toFixed(2)}px, 0, 0)`;
      }

      if (half2 > 0 && track2Ref.current) {
        // Ligne 2 : glisse vers la droite en boucle sans couture
        offset2 = ((offset2 - totalSpeed * dt) % half2 + half2) % half2;
        track2Ref.current.style.transform = `translate3d(${(-offset2).toFixed(2)}px, 0, 0)`;
      }

      updateScrollStages();
      rafId = window.requestAnimationFrame(tick);
    };

    updateScrollStages();
    rafId = window.requestAnimationFrame(tick);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [reducedMotion]);

  const handleScrollToSelection = () => {
    const target = document.getElementById("home-selection");
    if (target) {
      target.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
    }
  };

  return (
    <div className="w-full relative" style={{ backgroundColor: bgSteps[0] }}>
      {/* Header clair avec logo, menu et icônes en noir ; pastille Noël noire sur fond orange */}
      <Header variant="home-light" isOnOrange={isOnOrange} />

      <section
        id="hero-couleurs"
        ref={sectionRef}
        aria-label="Spoolio — Pas utile. Totally génial."
        className={`relative w-full font-be-vietnam ${
          reducedMotion ? "h-[100svh]" : "h-[175vh] md:h-[250vh]"
        }`}
        style={{ backgroundColor: bgSteps[0] }}
      >
        <div
          className="sticky top-0 h-[100svh] w-full overflow-hidden flex flex-col justify-between transition-[background-color] duration-300 ease-out"
          style={{ backgroundColor: activeBgColor }}
        >
          {/* Spacer pour le header fixe */}
          <div className="h-20 md:h-24 shrink-0" aria-hidden="true" />

          {/* Scène centrale : lignes cinétiques arrière + plante + H1 final figé */}
          <div className="relative flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden">
            {/* COUCHE 1 (z-10) : Deux lignes géantes inclinées en sens opposés (aria-hidden).
                Ligne 1 en haut (niveau haut des feuilles), ligne 2 en bas (sous le pot) pour que
                "GÉNIAL." reste 100 % lisible en entier à 390, 768 et 1440 px sans être caché par le cercle. */}
            {!reducedMotion && (
              <div
                ref={marqueeWrapRef}
                aria-hidden="true"
                className="pointer-events-none select-none absolute inset-0 z-10 flex flex-col items-center justify-between pt-[3.5svh] pb-[2svh] md:pt-[1.5svh] md:pb-[1svh] will-change-[opacity]"
              >
                <div className="w-[140vw] -rotate-[3deg] overflow-visible">
                  <div
                    ref={track1Ref}
                    className="flex w-max items-center whitespace-nowrap font-be-vietnam font-black uppercase text-[#0D0D0D] leading-[0.86] tracking-[-0.04em] text-[clamp(48px,12.5vw,136px)] will-change-transform"
                  >
                    <SloganTrackHalf prefix="l1a" />
                    <SloganTrackHalf prefix="l1b" />
                  </div>
                </div>

                <div className="w-[140vw] -rotate-[3deg] overflow-visible">
                  <div
                    ref={track2Ref}
                    className="flex w-max items-center whitespace-nowrap font-be-vietnam font-black uppercase text-[#0D0D0D] leading-[0.86] tracking-[-0.04em] text-[clamp(48px,12.5vw,136px)] will-change-transform"
                  >
                    <SloganTrackHalf prefix="l2a" />
                    <SloganTrackHalf prefix="l2b" />
                  </div>
                </div>
              </div>
            )}

            {/* COUCHE 2 (z-20) : Cercle blanc sans contour + plante à gros yeux
                Légèrement remontée pour laisser la seconde ligne ("GÉNIAL.") entièrement visible
                sous le pot et le cercle à 390, 768 et 1440 px. */}
            <div
              ref={plantWrapRef}
              className="relative z-20 flex items-center justify-center pointer-events-none select-none will-change-transform h-[48svh] max-h-[calc(100svh-255px)] md:h-[58svh] md:max-h-[calc(100svh-255px)] aspect-[450/565] max-w-[82vw] -translate-y-[6%] md:-translate-y-[10%]"
            >
              {/* Grand cercle blanc plat, sans contour, englobant le pot sans couvrir "GÉNIAL." dessous */}
              <div
                aria-hidden="true"
                className="absolute bottom-[-2%] left-1/2 -translate-x-1/2 h-[74%] aspect-square rounded-full bg-white"
              />
              {/* Objet détouré tiré aléatoirement à chaque refresh, proportions conservées */}
              {selectedImage && (
                <img
                  ref={heroImgRef}
                  src={selectedImage.url}
                  alt={selectedImage.alt}
                  width={450}
                  height={565}
                  fetchPriority="high"
                  onLoad={() => setImageReady(true)}
                  onError={() => setImageReady(true)}
                  style={{
                    transform: `translateY(${selectedImage.offsetY ?? 0}%) scale(${(selectedImage.scale ?? 100) / 100})`,
                  }}
                  className={`relative z-10 h-full w-full object-contain origin-center transition-opacity duration-200 ${
                    imageReady ? "opacity-100" : "opacity-0"
                  }`}
                />
              )}
            </div>

            {/* COUCHE 3 (z-30) : Un seul vrai H1 au premier plan, figé à la fin (et fixe en reduced-motion).
                Entièrement lisible devant la plante sans aucune lettre cachée, yeux dégagés au centre. */}
            <h1
              ref={finalHeadingRef}
              className="pointer-events-none select-none absolute inset-0 z-30 flex flex-col items-center justify-between py-[2svh] sm:py-[2.5svh] md:py-[2svh] pl-8 pr-5 sm:px-8 lg:px-12 text-center font-be-vietnam font-black uppercase text-[#0D0D0D] leading-[0.88] tracking-[-0.045em] will-change-[transform,opacity]"
              style={{
                opacity: reducedMotion ? 1 : 0,
                transform: "translate3d(0, 0, 0)",
              }}
            >
              <span className="block whitespace-nowrap text-[clamp(42px,11vw,156px)]">
                PAS UTILE.
              </span>
              <span className="block whitespace-nowrap text-[clamp(32px,8.8vw,144px)]">
                TOTALLY GÉNIAL.
              </span>
            </h1>
          </div>

          {/* Barre basse : texte bas gauche + bouton noir bas droite */}
          <div className="relative z-40 w-full max-w-[1440px] mx-auto pl-6 pr-4 sm:px-8 lg:px-12 pb-5 sm:pb-6 lg:pb-7 pt-2 flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-6 shrink-0">
            <p className="font-be-vietnam font-bold text-[#0D0D0D] text-sm sm:text-base lg:text-lg leading-[1.25] tracking-[-0.015em] max-w-[300px] sm:max-w-[380px]">
              L&apos;atelier d&apos;objets pop qui ont une tronche. Faits dans le Nord.
            </p>

            <button
              type="button"
              onClick={handleScrollToSelection}
              className="no-invert self-start sm:self-end inline-flex items-center justify-center gap-2.5 px-6 py-3.5 bg-[#0D0D0D] hover:bg-[#0D0D0D]/85 text-[#FFF8EC] font-be-vietnam font-black uppercase text-xs sm:text-sm tracking-[0.04em] cursor-pointer transition-colors duration-150 shrink-0"
              style={{ color: "#FFF8EC" }}
            >
              <span style={{ color: "#FFF8EC" }}>Voir les objets</span>
              <span aria-hidden="true" style={{ color: "#FFF8EC" }}>
                ↓
              </span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
