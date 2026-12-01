"use client";

import Link from "next/link";
import Image from "next/image";
import { ChevronRight } from "lucide-react";

export interface CategoryPortal {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  count: string;
  href: string;
}

export const CATEGORY_PORTALS: CategoryPortal[] = [
  {
    id: "art-toys",
    code: "01 //",
    title: "ART TOYS & CURIOSITÉS",
    subtitle: "Créatures articulées, personnages pop et pièces de collection.",
    imageUrl: "/images/kurb-art-toy.jpg",
    count: "ART TOYS",
    href: "/art-toys",
  },
  {
    id: "tactile",
    code: "02 //",
    title: "TACTILE & FOCUS",
    subtitle: "Clickers mécaniques ASMR, fidgets et mouvements de précision.",
    imageUrl: "/images/clicker_gallery_0.webp",
    count: "TACTILE",
    href: "/tactile",
  },
  {
    id: "objets-deco",
    code: "03 //",
    title: "OBJETS & DÉCO",
    subtitle: "Supports de bureau, rangements inattendus et curiosités déco.",
    imageUrl: "/images/imported/Spoolio-crane-dragon-vide-poche-12-portal.webp",
    count: "DÉCO",
    href: "/objets-deco",
  },
  {
    id: "tabletop",
    code: "04 //",
    title: "TABLETOP & JEUX",
    subtitle: "Tours à dés épurées, accessoires de cartes et jeux de société.",
    imageUrl: "/images/imported/Spoolio-tour-a-de-pont-levis-1-portal.webp",
    count: "TABLETOP",
    href: "/tabletop",
  },
  {
    id: "createur-cliqueur",
    code: "05 //",
    title: "CRÉATEUR DE CLICKER",
    subtitle: "Compose ton clicker mécanique sur-mesure : switchs, couleurs et gravure.",
    imageUrl: "/images/clicker_gallery_2.webp",
    count: "SUR-MESURE",
    href: "/createur-cliqueur",
  },
];

export default function HomeCategoryPortals() {
  return (
    <section className="w-full max-w-[1200px] px-4 py-4 sm:py-8 md:py-12 relative z-10 font-sans">
      {/* Grille de 5 cartes : format bandeau compact sur mobile, 5 colonnes sur desktop */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {CATEGORY_PORTALS.map((portal) => (
          <Link
            key={portal.id}
            href={portal.href}
            className="group relative aspect-[2.2/1] sm:aspect-[4/5] rounded-xl sm:rounded-2xl overflow-hidden border border-neutral-200 bg-white cursor-pointer transition-all duration-300 hover:border-neutral-400 hover:shadow-xl shadow-xs block"
          >
            {/* Image d'ambiance avec zoom fluide au survol */}
            <Image
              src={portal.imageUrl}
              alt={portal.title}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 33vw, 20vw"
              className="object-cover object-center filter brightness-[0.85] group-hover:brightness-[0.95] group-hover:scale-105 transition-all duration-500 ease-out"
            />

            {/* Filtre sombre en dégradé pour garantir une lisibilité absolue des textes */}
            <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/90 via-neutral-950/45 to-neutral-950/15 pointer-events-none" />

            {/* Indexation claire en typographie monospace orange */}
            <div className="absolute top-2.5 left-3 sm:top-4 sm:left-4 z-10 flex items-center justify-between w-[calc(100%-1.5rem)] sm:w-[calc(100%-2rem)]">
              <span className="font-mono text-xs sm:text-sm tracking-wider text-[#FF5500] font-bold">
                {portal.code}
              </span>
              <span className="font-mono text-[9px] sm:text-[10px] text-white bg-neutral-900/80 backdrop-blur-md px-1.5 sm:px-2 py-0.5 rounded border border-neutral-700/80 font-semibold">
                {portal.count}
              </span>
            </div>

            {/* Contenu textuel bas de tuile */}
            <div className="absolute bottom-2.5 left-3 right-3 sm:bottom-5 sm:left-5 sm:right-5 z-10 flex flex-col justify-end space-y-1 sm:space-y-2">
              <h3 className="font-bold text-sm sm:text-lg text-white leading-tight font-sans">
                {portal.title}
              </h3>
              <p className="text-[11px] sm:text-xs text-neutral-300 font-light line-clamp-1 sm:line-clamp-2 leading-relaxed font-sans">
                {portal.subtitle}
              </p>

              <div className="pt-0.5 sm:pt-2 flex items-center gap-1.5 text-[10px] sm:text-[11px] font-mono text-[#FF5500] uppercase tracking-wider group-hover:translate-x-1 transition-transform font-bold">
                <span>Explorer l&apos;univers</span>
                <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
