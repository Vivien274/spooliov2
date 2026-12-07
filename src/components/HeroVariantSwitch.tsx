"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import AnimatedHero from "@/components/AnimatedHero";
import HeroMarqueeBanner from "@/components/HeroMarqueeBanner";
import HeroManifeste from "@/components/HeroManifeste";

export type HeroVariant = "manifeste" | "classic";

/**
 * Interrupteur unique pour choisir le hero de la page d'accueil.
 * Surchargeable via l'URL sans redéployer : ?hero=classic ou ?hero=manifeste
 */
export const HERO_VARIANT: HeroVariant = "manifeste";

interface HeroVariantSwitchProps {
  classicHeroProps: Record<string, any>;
}

function HeroVariantResolver({ classicHeroProps }: HeroVariantSwitchProps) {
  const searchParams = useSearchParams();
  const param = searchParams.get("hero");
  const activeVariant: HeroVariant =
    param === "classic" || param === "manifeste" ? param : HERO_VARIANT;

  if (activeVariant === "classic") {
    return (
      <>
        <AnimatedHero {...(classicHeroProps as any)} />
        <HeroMarqueeBanner />
      </>
    );
  }

  return <HeroManifeste />;
}

export default function HeroVariantSwitch({ classicHeroProps }: HeroVariantSwitchProps) {
  const fallback =
    HERO_VARIANT === "classic" ? (
      <>
        <AnimatedHero {...(classicHeroProps as any)} />
        <HeroMarqueeBanner />
      </>
    ) : (
      <HeroManifeste />
    );

  return (
    <Suspense fallback={fallback}>
      <HeroVariantResolver classicHeroProps={classicHeroProps} />
    </Suspense>
  );
}
