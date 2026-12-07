"use client";

import Link from "next/link";
import Image from "next/image";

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

interface HomeCategoryPortalsProps {
  limit?: number;
}

export default function HomeCategoryPortals({ limit }: HomeCategoryPortalsProps = {}) {
  const portals = typeof limit === "number" ? CATEGORY_PORTALS.slice(0, limit) : CATEGORY_PORTALS;
  const isFourCol = portals.length === 4;

  return (
    <section
      aria-labelledby="home-universes-title"
      className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 relative z-10 font-be-vietnam"
    >
      <div className="mb-8 sm:mb-10">
        <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#FF5500] block mb-2">
          UNIVERS
        </span>
        <h2
          id="home-universes-title"
          className="text-3xl sm:text-4xl lg:text-[42px] font-black tracking-[-0.03em] text-[#0D0D0D] leading-tight"
        >
          Explorer par univers
        </h2>
      </div>

      <div
        className={`grid grid-cols-2 gap-3.5 sm:gap-5 ${
          isFourCol ? "lg:grid-cols-4" : "md:grid-cols-3 lg:grid-cols-5"
        }`}
      >
        {portals.map((portal, idx) => {
          const isLastFeatured = !isFourCol && idx === portals.length - 1;
          return (
          <Link
            key={portal.id}
            href={portal.href}
            className={`group relative rounded-xl overflow-hidden border border-[#E4E4E0] bg-white cursor-pointer transition-colors duration-200 hover:border-[#0D0D0D] block ${
              isLastFeatured
                ? "col-span-2 md:col-span-1 aspect-[2.1/1] md:aspect-[4/5]"
                : "aspect-[4/4.5] sm:aspect-[4/5]"
            }`}
          >
            {/* Image d'ambiance avec zoom fluide au survol */}
            <Image
              src={portal.imageUrl}
              alt={portal.title}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
              className="object-cover object-center filter brightness-[0.85] group-hover:brightness-[0.95] group-hover:scale-105 transition-all duration-500 ease-out"
            />

            {/* Filtre sombre en dégradé pour garantir une lisibilité absolue des textes */}
            <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/90 via-neutral-950/35 to-transparent pointer-events-none" />

            {/* Contenu textuel bas de tuile */}
            <div className="no-invert absolute bottom-3 left-3.5 right-3.5 sm:bottom-5 sm:left-5 sm:right-5 z-10 flex flex-col justify-end space-y-1 sm:space-y-1.5">
              <h3 className="font-be-vietnam font-extrabold text-sm sm:text-lg text-white leading-tight tracking-tight">
                {portal.title}
              </h3>
              <p className="font-be-vietnam text-[11px] sm:text-xs text-neutral-200 font-normal line-clamp-2 leading-relaxed">
                {portal.subtitle}
              </p>
            </div>
          </Link>
          );
        })}
      </div>
    </section>
  );
}
