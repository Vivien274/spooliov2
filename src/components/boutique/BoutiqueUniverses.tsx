"use client";

import Link from "next/link";
import Image from "next/image";
import { Check, ArrowRight } from "lucide-react";

export interface UniverseDef {
  id: string;
  title: string;
  tagline: string;
  description: string;
  imageUrl: string;
  href: string;
  categoryKeywords: string[];
}

export const BOUTIQUE_UNIVERSES: UniverseDef[] = [
  {
    id: "art-toys",
    title: "Art Toys & Curiosités",
    tagline: "Personnages & Curiosités",
    description: "Pièces à exposer et garder sous les yeux",
    imageUrl: "/images/marcel_octopus.jpg",
    href: "/art-toys",
    categoryKeywords: [
      "art-toy",
      "art toy",
      "créature",
      "creature",
      "curiosit",
      "figurine",
      "dragon",
      "monstre",
      "animau",
    ],
  },
  {
    id: "tactile",
    title: "Tactile & Focus",
    tagline: "Objets tactiles & mécaniques",
    description: "Clickers nets, fidgets & switchs",
    imageUrl: "/images/clicker_gallery_0.jpg",
    href: "/tactile",
    categoryKeywords: [
      "clicker",
      "cliqueur",
      "fidget",
      "mecanisme",
      "mécanisme",
      "switch",
      "gyro",
      "tactile",
    ],
  },
  {
    id: "objets-deco",
    title: "Objets & Déco",
    tagline: "Design & Quotidien",
    description: "Supports, bureau & rangements",
    imageUrl: "/images/imported/Spoolio-crane-dragon-vide-poche-12-scaled.webp",
    href: "/objets-deco",
    categoryKeywords: [
      "déco",
      "deco",
      "support",
      "rangement",
      "bureau",
      "boite",
      "boîte",
      "setup",
      "vase",
    ],
  },
  {
    id: "tabletop",
    title: "Tabletop & Jeux",
    tagline: "Jeux & Accessoires",
    description: "Tours à dés, cartes & jeux",
    imageUrl: "/images/imported/Spoolio-tour-a-de-pont-levis-1-scaled.webp",
    href: "/tabletop",
    categoryKeywords: [
      "tabletop",
      "jeu",
      "jeux",
      "dés",
      "des",
      "tour",
      "cartes",
      "carte",
      "plateau",
    ],
  },
];

interface BoutiqueUniversesProps {
  selectedUniverse: string | null;
  onSelectUniverse: (universeId: string | null) => void;
}

export default function BoutiqueUniverses({
  selectedUniverse,
  onSelectUniverse,
}: BoutiqueUniversesProps) {
  const activeUniverseObj = BOUTIQUE_UNIVERSES.find((u) => u.id === selectedUniverse);

  return (
    <section id="nos-univers" className="mb-6 font-be-vietnam select-none" aria-label="Filtrer par univers">
      <div className="flex lg:grid lg:grid-cols-4 gap-2.5 sm:gap-3 overflow-x-auto pb-1 scrollbar-none snap-x">
        {BOUTIQUE_UNIVERSES.map((universe) => {
          const isSelected = selectedUniverse === universe.id;

          return (
            <button
              key={universe.id}
              type="button"
              onClick={() => onSelectUniverse(isSelected ? null : universe.id)}
              className={`min-w-[210px] sm:min-w-0 flex-1 snap-start p-2.5 border-2 border-[#0D0D0D] text-left transition-colors cursor-pointer flex items-center gap-3 shrink-0 focus-visible:outline-[3px] focus-visible:outline-[#FF5500] ${
                isSelected
                  ? "bg-[#FFD23F] text-[#0D0D0D]"
                  : "bg-white hover:bg-[#FFF8EC] text-[#0D0D0D]"
              }`}
            >
              <div className="relative w-11 h-11 overflow-hidden bg-[#FFF8EC] shrink-0 border-2 border-[#0D0D0D]">
                <Image
                  src={universe.imageUrl}
                  alt={universe.title}
                  fill
                  sizes="44px"
                  className="object-cover"
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-black uppercase tracking-[0.03em] leading-tight truncate text-[#0D0D0D]">
                    {universe.title}
                  </span>
                  {isSelected && (
                    <span className="no-invert w-5 h-5 bg-[#0D0D0D] text-[#FFF8EC] flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" style={{ color: "#FFF8EC" }} aria-hidden="true" />
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-[#0D0D0D]/75 font-semibold leading-none block truncate mt-1">
                  {universe.description}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {activeUniverseObj && (
        <div className="mt-2.5 px-4 py-2.5 bg-[#FFD23F] border-2 border-[#0D0D0D] flex items-center justify-between text-xs text-[#0D0D0D]">
          <span className="font-bold">
            Catalogue filtré sur <strong>{activeUniverseObj.title}</strong>
          </span>
          <Link
            href={activeUniverseObj.href}
            className="inline-flex items-center gap-1 font-black uppercase text-[#0D0D0D] hover:underline shrink-0 ml-2"
          >
            <span>Explorer la page Univers</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}
    </section>
  );
}
