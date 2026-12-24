"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { MANUFACTURING_LEAD_TIME_LABEL } from "@/lib/deliveryEstimate";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  ArrowLeft,
  MapPin,
  ShoppingBag,
  Keyboard,
  Gift,
  TreePine,
  Dices,
  Ticket,
  Compass,
  Star,
  Mail,
  Sparkles,
} from "lucide-react";

export interface LinkItem {
  id: string;
  title: string;
  subtitle?: string;
  url: string;
  icon?: string;
  badge?: string;
  style?: "normal" | "glow" | "pulse" | "highlight";
  isPublished: boolean;
  order: number;
  clicks?: number;
}

export interface HubEvent {
  id: string;
  title: string;
  date: string;
  location: string;
  description?: string;
  linkUrl?: string;
  linkLabel?: string;
  badge?: string;
  isPublished: boolean;
  order: number;
}

export interface HubProfile {
  title: string;
  subtitle: string;
  avatar: string;
  verifiedBadge?: boolean;
  theme?: string;
  instagramPhotos?: string[];
  socials?: {
    tiktok?: string;
    instagram?: string;
    facebook?: string;
    youtube?: string;
    email?: string;
  };
}

interface LinkHubClientProps {
  initialProfile?: HubProfile;
  initialLinks?: LinkItem[];
  initialEvents?: HubEvent[];
  isPreview?: boolean;
}

const DEFAULT_PROFILE: HubProfile = {
  title: "Spoolio",
  subtitle: "Objets pop qui ont une tronche. Faits à la main à Comines.",
  avatar: "/images/spoolio-avatar.png",
  verifiedBadge: true,
  instagramPhotos: [
    "/images/clicker_gallery_0.jpg",
    "/images/marcel_octopus.jpg",
    "/images/alien_capsule.jpg",
  ],
  socials: {
    tiktok: "https://www.tiktok.com/@spoolio.fr",
    instagram: "https://www.instagram.com/spoolio.fr",
    facebook: "https://www.facebook.com/spoolio.fr",
    email: "contact@spoolio.fr",
  },
};

const STANDARD_ICON_PALETTE = [
  "no-invert bg-[#FF5500] text-white",
  "no-invert bg-[#2F3CD9] text-white",
  "bg-[#37F785] text-[#0D0D0D]",
  "bg-[#FFE066] text-[#0D0D0D]",
] as const;

// Nettoyage systématique des emojis pour préserver la DA épurée
function cleanEmoji(text?: string): string {
  if (!text) return "";
  return text
    .replace(
      /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F600}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]/gu,
      ""
    )
    .trim();
}

// Mapper d'icônes Lucide pour chaque lien
function renderLinkIcon(
  iconString?: string,
  linkId?: string,
  title?: string,
  className = "w-5 h-5"
) {
  const str = (iconString || "").toLowerCase().trim();
  const id = (linkId || "").toLowerCase();
  const normalizedTitle = (title || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (
    str === "shopping-bag" ||
    str.includes("boutique") ||
    str.includes("cart") ||
    id === "link-boutique"
  ) {
    return <ShoppingBag className={className} aria-hidden="true" />;
  }
  if (
    str === "keyboard" ||
    str.includes("clicker") ||
    str.includes("clavier") ||
    id === "link-clicker"
  ) {
    return <Keyboard className={className} aria-hidden="true" />;
  }
  if (
    str === "tree-pine" ||
    str.includes("noel") ||
    str.includes("sapin") ||
    id.includes("noel") ||
    id.includes("sapin") ||
    normalizedTitle.includes("noel") ||
    normalizedTitle.includes("sapin")
  ) {
    return <TreePine className={className} aria-hidden="true" />;
  }
  if (
    str === "gift" ||
    str.includes("pochette") ||
    str.includes("cadeau") ||
    id === "link-pochette"
  ) {
    return <Gift className={className} aria-hidden="true" />;
  }
  if (
    str === "dices" ||
    str.includes("loterie") ||
    str.includes("roue") ||
    id === "link-loterie"
  ) {
    return <Dices className={className} aria-hidden="true" />;
  }
  if (str === "ticket" || str.includes("tombola") || id === "link-tombola") {
    return <Ticket className={className} aria-hidden="true" />;
  }
  if (str === "compass" || str.includes("boussole") || id === "link-boussole") {
    return <Compass className={className} aria-hidden="true" />;
  }
  if (
    str === "star" ||
    str.includes("avis") ||
    str.includes("review") ||
    id === "link-reviews"
  ) {
    return <Star className={className} aria-hidden="true" />;
  }

  return <Sparkles className={className} aria-hidden="true" />;
}

// Icônes officielles des réseaux
function TikTokIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 1 1-5.2-1.74 2.89 2.89 0 0 1 2.31-2.82V7.59a6.34 6.34 0 0 0-5.71 6.31 6.33 6.33 0 0 0 11.39 3.86 6.33 6.33 0 0 0 .66-2.73V8.8a8.28 8.28 0 0 0 4.77 1.51V6.86a4.82 4.82 0 0 1-1.04-.17z" />
    </svg>
  );
}

function InstagramIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

function FacebookIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

function YouTubeIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

export default function LinkHubClient({
  initialProfile,
  initialLinks,
  initialEvents,
  isPreview = false,
}: LinkHubClientProps) {
  const [profile, setProfile] = useState<HubProfile>(initialProfile || DEFAULT_PROFILE);
  const [links, setLinks] = useState<LinkItem[]>(initialLinks || []);
  const [events, setEvents] = useState<HubEvent[]>(initialEvents || []);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (initialProfile) setProfile(initialProfile);
  }, [initialProfile]);

  useEffect(() => {
    if (initialLinks) setLinks(initialLinks);
  }, [initialLinks]);

  useEffect(() => {
    if (initialEvents) setEvents(initialEvents);
  }, [initialEvents]);

  useEffect(() => {
    if (!initialLinks || !initialEvents) {
      fetch("/api/links")
        .then((res) => res.json())
        .then((data) => {
          if (data.success) {
            if (data.profile) setProfile(data.profile);
            if (data.links) setLinks(data.links);
            if (data.events) setEvents(data.events);
          }
        })
        .catch((e) => console.error("Error loading links:", e));
    }
  }, [initialLinks, initialEvents]);

  const handleLinkClick = (linkId: string) => {
    if (isPreview) return;
    try {
      fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "click", linkId }),
      });
    } catch (e) {}
  };

  const publishedEvents = events.filter((ev) => ev.isPublished !== false);
  const publishedLinks = links.filter((l) => l.isPublished !== false);

  const isBoutiqueHero = (link: LinkItem) => {
    return link.id === "link-boutique" || link.url.includes("/boutique");
  };

  const isClickerHero = (link: LinkItem) => {
    return link.id === "link-clicker";
  };

  const instaPhotos =
    profile.instagramPhotos && profile.instagramPhotos.length >= 3
      ? profile.instagramPhotos.slice(0, 3)
      : [
          "/images/clicker_gallery_0.jpg",
          "/images/marcel_octopus.jpg",
          "/images/alien_capsule.jpg",
        ];

  const displayName =
    cleanEmoji(profile.title).replace(/\.fr$/i, "").trim() || "Spoolio";

  const instagramUrl =
    profile.socials?.instagram || "https://www.instagram.com/spoolio.fr";

  const getMotionProps = (stepIndex: number) =>
    prefersReducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.22,
            delay: 0.03 * stepIndex,
            ease: [0.22, 1, 0.36, 1] as const,
          },
        };

  const tapProps = prefersReducedMotion ? {} : { whileTap: { scale: 0.97 } };

  const boutiqueLink = publishedLinks.find(isBoutiqueHero);
  const clickerLink = publishedLinks.find(isClickerHero);
  const standardLinks = publishedLinks.filter(
    (l) => l.id !== boutiqueLink?.id && l.id !== clickerLink?.id
  );

  const BOUTIQUE_THUMB_TILTS = [
    "-rotate-6 z-0",
    "rotate-0 z-10 -translate-y-0.5",
    "rotate-6 z-20",
  ] as const;

  const isExternalLink = (url: string) =>
    url.startsWith("http") && !url.includes("spoolio.fr");

  return (
    <div className="w-full min-h-screen bg-white text-[#0D0D0D] font-be-vietnam flex flex-col items-center justify-between px-4 sm:px-6 pb-8 pt-2 sm:pt-4 overflow-x-hidden selection:bg-[#FF5500] selection:text-white antialiased">
      <div className="w-full max-w-xl mx-auto space-y-4 sm:space-y-5 flex flex-col items-center">
        {/* Retour discret vers le site principal */}
        <div className="w-full flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 min-h-[44px] pr-3 text-sm font-semibold text-[#0D0D0D]/65 hover:text-[#0D0D0D] transition-colors group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5500] rounded-lg"
          >
            <ArrowLeft
              className="w-4 h-4 text-[#FF5500] group-hover:-translate-x-0.5 transition-transform"
              aria-hidden="true"
            />
            <span>spoolio.fr</span>
          </Link>
        </div>

        {/* =========================================================================
            1. EN-TÊTE « ÎLOT NOIR » (DA HERO HOME)
           ========================================================================= */}
        <motion.header
          {...getMotionProps(0)}
          className="no-invert w-full rounded-xl bg-[#0D0D0D] text-white p-5 sm:p-6 border border-[#0D0D0D] space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-[#0000FF] border border-white/15 overflow-hidden shrink-0 relative">
                <Image
                  src={profile.avatar || "/images/spoolio-avatar.png"}
                  alt={displayName}
                  fill
                  unoptimized
                  className="object-cover spoolio-avatar-blink"
                  priority
                />
              </div>
              <div className="min-w-0">
                <p className="text-lg sm:text-xl font-black tracking-tight text-white leading-none truncate">
                  {displayName}
                </p>
              </div>
            </div>

            <span className="shrink-0 font-mono text-[11px] font-medium text-white/75 bg-white/10 border border-white/15 px-2.5 py-1 rounded-full">
              Comines (59)
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="text-[28px] sm:text-4xl font-black tracking-tight leading-[1.04] text-white">
              Pas utile. Totally{" "}
              <span className="text-[#37F785]">GÉNIAL.</span>
            </h1>
            <p className="text-sm sm:text-[15px] font-medium text-white/70 leading-snug">
              Objets pop qui ont une tronche. Faits à la main à Comines.
            </p>
          </div>
        </motion.header>

        {/* =========================================================================
            2..5. CARTES PLEINE LARGEUR PUIS GRILLE 2 COLONNES DES LIENS STANDARDS
           ========================================================================= */}
        <div className="w-full grid grid-cols-2 gap-3">
          {/* 2. CARTE BOUTIQUE (LA PLUS VISIBLE — FOND ORANGE #FF5500) */}
          {boutiqueLink && (
            <motion.a
              key={boutiqueLink.id}
              href={boutiqueLink.url}
              onClick={() => handleLinkClick(boutiqueLink.id)}
              target={isExternalLink(boutiqueLink.url) ? "_blank" : undefined}
              rel={
                isExternalLink(boutiqueLink.url)
                  ? "noopener noreferrer"
                  : undefined
              }
              {...getMotionProps(1)}
              {...tapProps}
              className="no-invert col-span-2 group relative rounded-xl bg-[#FF5500] text-white border-2 border-[#0D0D0D] p-4 sm:p-6 transition-[transform,box-shadow] duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_#0D0D0D] flex flex-col gap-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-1.5 min-w-0 flex-1">
                  <span className="inline-block font-mono text-[10px] font-bold uppercase tracking-wider bg-[#0D0D0D] text-white px-2 py-0.5 rounded-md">
                    {MANUFACTURING_LEAD_TIME_LABEL}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight leading-none text-white">
                    La boutique
                  </h2>
                  <p className="text-sm font-medium text-white/95 line-clamp-2 leading-snug">
                    {cleanEmoji(boutiqueLink.subtitle) ||
                      "Art toys, fidgets et curiosités imprimés à la demande"}
                  </p>
                </div>

                {/* Vignettes produits agrandies, superposées et inclinées à droite */}
                <div
                  className="flex items-center self-center -space-x-5 shrink-0 pr-1"
                  aria-hidden="true"
                >
                  {instaPhotos.slice(0, 3).map((photo, pIdx) => (
                    <div
                      key={pIdx}
                      className={`relative w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-xl overflow-hidden border-2 border-[#0D0D0D] bg-white shrink-0 shadow-[2px_2px_0_#0D0D0D] ${
                        BOUTIQUE_THUMB_TILTS[pIdx] || ""
                      }`}
                    >
                      <Image
                        src={photo}
                        alt=""
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <span className="inline-flex items-center justify-center gap-2 min-h-[44px] w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#0D0D0D] text-white text-sm font-extrabold tracking-tight group-hover:bg-[#1E1E1E] transition-colors">
                  <span>Voir les objets</span>
                  <ArrowRight
                    className="w-4 h-4 group-hover:translate-x-1 transition-transform"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </motion.a>
          )}

          {/* 3. BLOC INSTAGRAM (JUSTE APRÈS LA BOUTIQUE) */}
          <motion.section
            key="instagram-highlight-feed"
            aria-label="Instagram Spoolio"
            {...getMotionProps(2)}
            className="col-span-2 rounded-xl bg-[#FAF9F6] border border-[#E4E4E0] p-4 sm:p-5 space-y-3.5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-white border border-[#E4E4E0] text-[#0D0D0D] flex items-center justify-center shrink-0">
                  <InstagramIcon className="w-5 h-5" />
                </div>
                <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-[#0D0D0D] leading-tight">
                  Les coulisses de l&apos;atelier
                </h2>
              </div>

              <motion.a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                {...tapProps}
                className="no-invert inline-flex items-center justify-center gap-1.5 min-h-[44px] w-full sm:w-auto px-4 py-2 rounded-xl bg-[#0D0D0D] hover:bg-[#FF5500] text-white text-xs sm:text-sm font-bold tracking-tight transition-[background-color,transform,box-shadow] duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#0D0D0D] shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5500]"
              >
                <span>Suivre @spoolio.fr</span>
              </motion.a>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {instaPhotos.map((photo, pIdx) => (
                <a
                  key={pIdx}
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Voir la publication Instagram Spoolio ${pIdx + 1}`}
                  className="group/photo relative aspect-square rounded-xl overflow-hidden bg-white border border-[#E4E4E0] hover:border-[#0D0D0D] transition-colors block focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5500]"
                >
                  <Image
                    src={photo}
                    alt={`Création atelier Spoolio ${pIdx + 1}`}
                    fill
                    unoptimized
                    className="object-cover transition-transform duration-300 group-hover/photo:scale-105"
                  />
                </a>
              ))}
            </div>
          </motion.section>

          {/* 4. CARTE CLICKER EN VEDETTE (FOND NOIR #0D0D0D) */}
          {clickerLink && (
            <motion.a
              key={clickerLink.id}
              href={clickerLink.url}
              onClick={() => handleLinkClick(clickerLink.id)}
              target={isExternalLink(clickerLink.url) ? "_blank" : undefined}
              rel={
                isExternalLink(clickerLink.url)
                  ? "noopener noreferrer"
                  : undefined
              }
              {...getMotionProps(3)}
              {...tapProps}
              className="no-invert col-span-2 group relative rounded-xl bg-[#0D0D0D] text-white border-2 border-[#0D0D0D] p-5 sm:p-6 transition-[transform,box-shadow] duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_#FF5500] flex flex-col gap-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5500]"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#37F785] text-[#0D0D0D] text-[11px] font-black uppercase tracking-wide">
                  BEST-SELLER
                </span>
                <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-white text-[#0D0D0D] text-xs font-extrabold tracking-tight">
                  Dès 3 €
                </span>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-white/10 border border-white/15 text-[#37F785] flex items-center justify-center shrink-0">
                  <Keyboard className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="space-y-1 min-w-0 flex-1">
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight leading-tight text-white">
                    {cleanEmoji(clickerLink.title)}
                  </h2>
                  {cleanEmoji(clickerLink.subtitle) && (
                    <p className="text-xs sm:text-sm font-medium text-white/75 line-clamp-2 leading-snug">
                      {cleanEmoji(clickerLink.subtitle)}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-0.5">
                <span className="no-invert inline-flex items-center justify-center gap-2 min-h-[44px] w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#FF5500] text-white text-sm font-extrabold tracking-tight group-hover:bg-[#E04800] transition-colors">
                  <span>Créer le mien</span>
                  <ArrowRight
                    className="w-4 h-4 group-hover:translate-x-1 transition-transform"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </motion.a>
          )}

          {/* 5. LIENS STANDARDS (GRILLE 2 COLONNES, DERNIER EN COL-SPAN-2 SI IMPAIR) */}
          {standardLinks.map((link, idx) => {
            const titleClean = cleanEmoji(link.title);
            const subtitleClean = cleanEmoji(link.subtitle);
            const isExternal = isExternalLink(link.url);
            const colorClass =
              STANDARD_ICON_PALETTE[idx % STANDARD_ICON_PALETTE.length];
            const isLastOdd =
              standardLinks.length % 2 === 1 &&
              idx === standardLinks.length - 1;

            return (
              <motion.a
                key={link.id}
                href={link.url}
                onClick={() => handleLinkClick(link.id)}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noopener noreferrer" : undefined}
                {...getMotionProps(idx + 4)}
                {...tapProps}
                className={`${
                  isLastOdd ? "col-span-2" : ""
                } group relative rounded-xl bg-[#FAF9F6] border border-[#E4E4E0] hover:border-[#0D0D0D] p-3.5 sm:p-4 transition-[transform,box-shadow,border-color] duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_#0D0D0D] flex flex-col justify-between gap-3 cursor-pointer min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5500]`}
              >
                <div className="space-y-3 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`w-10 h-10 rounded-lg border border-[#0D0D0D]/15 flex items-center justify-center shrink-0 ${colorClass}`}
                    >
                      {renderLinkIcon(link.icon, link.id, titleClean, "w-5 h-5")}
                    </div>

                    {link.badge && (
                      <span
                        className={`text-[10px] font-extrabold uppercase tracking-wide px-2 py-0.5 rounded-md bg-white text-[#0D0D0D] border border-[#E4E4E0] truncate min-w-0 ${
                          isLastOdd
                            ? "max-w-[160px]"
                            : "max-w-[88px] sm:max-w-[120px]"
                        }`}
                      >
                        {cleanEmoji(link.badge)}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1 min-w-0">
                    <h3 className="text-sm sm:text-base font-extrabold tracking-tight text-[#0D0D0D] group-hover:text-[#FF5500] transition-colors leading-snug break-words">
                      {titleClean}
                    </h3>
                    {subtitleClean && (
                      <p className="text-xs text-[#0D0D0D]/65 leading-snug line-clamp-2">
                        {subtitleClean}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex justify-end">
                  <ArrowUpRight
                    className="w-4 h-4 text-[#0D0D0D]/45 group-hover:text-[#0D0D0D] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                    aria-hidden="true"
                  />
                </div>
              </motion.a>
            );
          })}
        </div>

        {/* =========================================================================
            6. ÉVÉNEMENTS (SI PRÉSENTS)
           ========================================================================= */}
        {publishedEvents.length > 0 && (
          <motion.section
            aria-label="Prochains rendez-vous"
            {...getMotionProps(publishedLinks.length + 3)}
            className="w-full space-y-2.5 pt-1"
          >
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#0D0D0D]/60 px-0.5">
              Rencontres &amp; marchés
            </h2>

            <div className="space-y-2.5">
              {publishedEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="group rounded-xl bg-[#FAF9F6] border border-[#E4E4E0] hover:border-[#0D0D0D] p-4 transition-[transform,box-shadow,border-color] duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_#0D0D0D] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="no-invert inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#FF5500] text-white text-[11px] font-bold tracking-tight">
                        {cleanEmoji(ev.date)}
                      </span>
                      {ev.badge && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-white text-[#0D0D0D] border border-[#E4E4E0] text-[10px] font-extrabold uppercase tracking-wide">
                          {cleanEmoji(ev.badge)}
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm sm:text-base font-extrabold tracking-tight text-[#0D0D0D] leading-snug">
                      {cleanEmoji(ev.title)}
                    </h3>

                    <p className="text-xs font-medium text-[#0D0D0D]/70 flex items-center gap-1.5">
                      <MapPin
                        className="w-3.5 h-3.5 text-[#FF5500] shrink-0"
                        aria-hidden="true"
                      />
                      <span>{cleanEmoji(ev.location)}</span>
                    </p>

                    {ev.description && (
                      <p className="text-xs text-[#0D0D0D]/65 leading-snug line-clamp-2 pt-0.5">
                        {cleanEmoji(ev.description)}
                      </p>
                    )}
                  </div>

                  {ev.linkUrl && (
                    <motion.a
                      href={ev.linkUrl}
                      target={ev.linkUrl.startsWith("http") ? "_blank" : undefined}
                      rel={
                        ev.linkUrl.startsWith("http")
                          ? "noopener noreferrer"
                          : undefined
                      }
                      {...tapProps}
                      className="no-invert inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-[#0D0D0D] hover:bg-[#FF5500] text-white text-xs font-bold tracking-tight transition-colors shrink-0 w-full sm:w-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5500]"
                    >
                      <span>{cleanEmoji(ev.linkLabel) || "Voir les infos"}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </motion.a>
                  )}
                </div>
              ))}
            </div>
          </motion.section>
        )}

        {/* =========================================================================
            7. RÉSEAUX (RANGÉE DE BOUTONS RONDS NOIRS, ICÔNES BLANCHES)
           ========================================================================= */}
        {profile.socials && (
          <motion.nav
            aria-label="Réseaux sociaux Spoolio"
            {...getMotionProps(publishedLinks.length + 4)}
            className="pt-3 w-full flex items-center justify-center gap-3 flex-wrap"
          >
            {profile.socials.instagram && (
              <motion.a
                href={profile.socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram Spoolio"
                {...tapProps}
                className="no-invert w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#0D0D0D] hover:bg-[#FF5500] text-white flex items-center justify-center transition-[background-color,transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#0D0D0D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5500]"
              >
                <InstagramIcon className="w-5 h-5" />
              </motion.a>
            )}

            {profile.socials.tiktok && (
              <motion.a
                href={profile.socials.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok Spoolio"
                {...tapProps}
                className="no-invert w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#0D0D0D] hover:bg-[#FF5500] text-white flex items-center justify-center transition-[background-color,transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#0D0D0D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5500]"
              >
                <TikTokIcon className="w-5 h-5" />
              </motion.a>
            )}

            {profile.socials.facebook && (
              <motion.a
                href={profile.socials.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook Spoolio"
                {...tapProps}
                className="no-invert w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#0D0D0D] hover:bg-[#FF5500] text-white flex items-center justify-center transition-[background-color,transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#0D0D0D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5500]"
              >
                <FacebookIcon className="w-5 h-5" />
              </motion.a>
            )}

            {profile.socials.youtube && (
              <motion.a
                href={profile.socials.youtube}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube Spoolio"
                {...tapProps}
                className="no-invert w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#0D0D0D] hover:bg-[#FF5500] text-white flex items-center justify-center transition-[background-color,transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#0D0D0D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5500]"
              >
                <YouTubeIcon className="w-5 h-5" />
              </motion.a>
            )}

            {profile.socials.email && (
              <motion.a
                href={`mailto:${profile.socials.email}`}
                aria-label="Envoyer un email à Spoolio"
                {...tapProps}
                className="no-invert w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#0D0D0D] hover:bg-[#FF5500] text-white flex items-center justify-center transition-[background-color,transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#0D0D0D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5500]"
              >
                <Mail className="w-5 h-5" aria-hidden="true" />
              </motion.a>
            )}
          </motion.nav>
        )}

        {/* =========================================================================
            8. FOOTER SIMPLE
           ========================================================================= */}
        <footer className="w-full pt-4 border-t border-[#E4E4E0] text-center">
          <p className="text-xs font-medium text-[#0D0D0D]/55">
            Spoolio · Comines (59) · Fait à la demande
          </p>
        </footer>
      </div>
    </div>
  );
}
