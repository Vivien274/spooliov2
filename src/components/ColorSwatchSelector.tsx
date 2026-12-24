"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Camera, Check, ChevronDown, ChevronUp, Heart, Palette, Sparkles } from "lucide-react";

type ColorGroup = "all" | "unis" | "bicolores" | "speciaux";

interface ColorSwatchSelectorProps {
  label: string;
  options: string[];
  selectedVal: string;
  onSelect: (opt: string) => void;
  favoriteOption?: string;
  photoOption?: string;
  isManyOptions?: boolean;
  showPaletteLink?: boolean;
}

const FEATURED_LIMIT = 8;
const DIRECT_DISPLAY_MAX = 10;

// Popular Spoolio colors prioritized in the first-glance swatch row
const POPULAR_COLOR_PRIORITY = [
  "bicolore bleu-vert",
  "bicolore bleu-violet",
  "arc en ciel",
  "bicolore bleu clair - rose",
  "bicolore bleu-rose",
  "noir",
  "blanc",
  "rose",
  "rose poudré",
  "rose pâle",
  "orange",
  "bleu",
  "bleu turquoise",
  "vert",
  "violet",
  "rouge",
  "argent",
  "argenté",
];

function normalizeColorKey(str: string): string {
  return str
    .toLowerCase()
    .replace(/[–—]/g, "-")
    .replace(/\s*-\s*/g, " - ")
    .replace(/\s+/g, " ")
    .trim();
}

export function getSwatchCssColor(colorName: string): string {
  if (!colorName) return "#ff4f00";
  const raw = colorName.toLowerCase().trim();
  const normalized = normalizeColorKey(colorName);

  const colorMap: Record<string, string> = {
    "arc en ciel":
      "conic-gradient(#ff0000 0deg, #ff7f00 45deg, #ffff00 90deg, #00ff00 135deg, #0000ff 180deg, #4b0082 225deg, #8b00ff 270deg, #ff0000 360deg)",
    "bicolore bleu clair - rose": "linear-gradient(135deg, #58a6ff 50%, #ff66cc 50%)",
    "bicolore bleu - rose": "linear-gradient(135deg, #58a6ff 50%, #ff66cc 50%)",
    "bicolore bleu-rose": "linear-gradient(135deg, #58a6ff 50%, #ff66cc 50%)",
    "bicolore bleu - vert": "linear-gradient(135deg, #2563eb 50%, #2ebd59 50%)",
    "bicolore bleu-vert": "linear-gradient(135deg, #2563eb 50%, #2ebd59 50%)",
    "bicolore bleu - violet mat": "linear-gradient(135deg, #2c3e50 50%, #8e44ad 50%)",
    "bicolore bleu-violet mat": "linear-gradient(135deg, #2c3e50 50%, #8e44ad 50%)",
    "bicolore bleu - violet": "linear-gradient(135deg, #00c6ff 50%, #a32eff 50%)",
    "bicolore bleu-violet": "linear-gradient(135deg, #00c6ff 50%, #a32eff 50%)",
    "bicolore or - rouge": "linear-gradient(135deg, #ffd700 50%, #ff2a2a 50%)",
    "bicolore or-rouge": "linear-gradient(135deg, #ffd700 50%, #ff2a2a 50%)",
    "bicolore or - argent": "linear-gradient(135deg, #ffd700 50%, #cfd9df 50%)",
    "bicolore or-argent": "linear-gradient(135deg, #ffd700 50%, #cfd9df 50%)",
    "bicolore rose - violet": "linear-gradient(135deg, #ff66cc 50%, #a32eff 50%)",
    "bicolore rose-violet": "linear-gradient(135deg, #ff66cc 50%, #a32eff 50%)",
    "bicolore": "linear-gradient(135deg, #ff4f00 50%, #a32eff 50%)",
    "rouge feu (dégradé orange / rouge)": "linear-gradient(to bottom, #ff4f00, #dc2626)",
    "rouge feu (dégradé)": "linear-gradient(to bottom, #ff4f00, #dc2626)",
    "feu": "linear-gradient(135deg, #facc15 0%, #ff5500 50%, #dc2626 100%)",
    "noir pailleté": "#26262c",
    "gris pailleté": "#9aa5a8",
    "vert foncé pailleté": "#1b5e2e",
    "vert pailleté": "#2e8b57",
    "argenté (reflets métal)": "#c8cfd6",
    "argenté": "#c8cfd6",
    "argent": "#c8cfd6",
    "or": "#eab308",
    "doré": "#eab308",
    "cuivre": "#b87333",
    "bois (imitation bois chêne moyen)": "#a0785a",
    "bois (imitation chêne)": "#a0785a",
    "bois": "#a0785a",
    "imitation roche (beige / marron)": "#8c8c82",
    "imitation roche": "#8c8c82",
    "roche": "#8c8c82",
    "marbre (gris moucheté)": "#e2e8f0",
    "gris marbre": "#d1d5db",
    "marbre": "#e5e7eb",
    "phosphorescent": "#d9ffd9",
    "transparent": "#f1f5f9",
    "blanc cassé": "#f5f0e6",
    "blanc os": "#eee8dc",
    "blanc (écriture noire)": "#ffffff",
    "blanc": "#ffffff",
    "noir (écriture blanche)": "#121214",
    "noir": "#121214",
    "gris clair": "#cbd5e1",
    "gris foncé": "#4b5563",
    "gris": "#7f8c8d",
    "beige (cacahuète)": "#c8a87a",
    "beige": "#c8a87a",
    "jaune soleil (chaud)": "#f59e0b",
    "jaune soleil": "#f59e0b",
    "jaune": "#ffd23f",
    "orange pêche": "#ffa07a",
    "orange translucide": "#ff8c42",
    "orange punch": "#ff4500",
    "orange / rouge brillant": "#ff3b00",
    "orange": "#ff5500",
    "rose poudré": "#f4a7b9",
    "rose pâle": "#ffd1dc",
    "rose clair": "#fbcfe8",
    "rose fluo": "#ff2e93",
    "rose brique": "#c96a6a",
    "rose": "#ff66cc",
    "rouge brique": "#9b2335",
    "rouge brillant": "#e52521",
    "rouge": "#e52521",
    "vert fluo / pomme": "#66ff33",
    "vert fluo": "#66ff33",
    "vert foncé": "#134e1e",
    "vert pâle": "#86efac",
    "vert clair": "#86efac",
    "vert menthe": "#6ee7b7",
    "vert": "#2ebd59",
    "violet": "#8b5cf6",
    "bleu canard": "#008080",
    "bleu marine": "#0d1b2a",
    "bleu turquoise": "#06b6d4",
    "bleu clair": "#58a6ff",
    "bleu": "#005cff",
    "marron (clair)": "#a0785a",
    "marron clair": "#a0785a",
    "marron moyen": "#7d4f35",
    "marron (foncé)": "#4e3224",
    "marron foncé": "#4e3224",
    "marron": "#7d4f35",
  };

  // 1. Correspondance exacte prioritaire (évite qu'"or" ne capture "orange" ou "phosphorescent")
  if (colorMap[raw]) return colorMap[raw];
  if (colorMap[normalized]) return colorMap[normalized];

  // 2. Repli uniquement par mot entier (frontières de mot) pour les variantes composées
  const sortedKeys = Object.keys(colorMap).sort((a, b) => b.length - a.length);
  for (const key of sortedKeys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const wordRe = new RegExp(`(^|[\\s\\-/(])${escaped}($|[\\s\\-/),])`, "i");
    if (wordRe.test(normalized) || wordRe.test(raw)) {
      return colorMap[key];
    }
  }
  return "#ff5500";
}

function classifyColorGroup(colorName: string): Exclude<ColorGroup, "all"> {
  const n = colorName.toLowerCase();
  if (
    n.includes("bicolore") ||
    n.includes("arc en ciel") ||
    n.includes("dégradé") ||
    n.includes("feu") ||
    n.includes("soie")
  ) {
    return "bicolores";
  }
  if (
    n.includes("paillet") ||
    n.includes("argent") ||
    n.includes("doré") ||
    n.includes("bois") ||
    n.includes("roche") ||
    n.includes("marbre") ||
    n.includes("phospho") ||
    n.includes("translucide") ||
    n.includes("transparent") ||
    n.includes("métal")
  ) {
    return "speciaux";
  }
  return "unis";
}

function isLightSwatch(colorName: string): boolean {
  const n = colorName.toLowerCase();
  return (
    n.includes("blanc") ||
    n.includes("marbre") ||
    n.includes("phospho") ||
    n.includes("transparent") ||
    n.includes("jaune") ||
    n.includes("rose pâle") ||
    n.includes("beige")
  );
}

export default function ColorSwatchSelector({
  label,
  options,
  selectedVal,
  onSelect,
  favoriteOption = "",
  photoOption = "",
  isManyOptions = false,
  showPaletteLink = false,
}: ColorSwatchSelectorProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [hoveredOpt, setHoveredOpt] = useState<string | null>(null);
  const [activeGroup, setActiveGroup] = useState<ColorGroup>("all");

  const favLower = favoriteOption.toLowerCase().trim();
  const photoLower = photoOption.toLowerCase().trim();

  const { featuredOptions, remainingCount } = useMemo(() => {
    if (options.length <= DIRECT_DISPLAY_MAX) {
      return { featuredOptions: options, remainingCount: 0 };
    }

    const picked: string[] = [];
    const seen = new Set<string>();

    const tryAdd = (opt: string | undefined) => {
      if (!opt) return;
      const key = opt.toLowerCase().trim();
      if (seen.has(key)) return;
      const actual = options.find((o) => o.toLowerCase().trim() === key);
      if (actual && picked.length < FEATURED_LIMIT) {
        picked.push(actual);
        seen.add(key);
      }
    };

    // 1. Photo option first, 2. Favorite option, 3. Currently selected
    tryAdd(photoOption);
    tryAdd(favoriteOption);
    tryAdd(selectedVal);

    // 4. Fill with popular Spoolio colors available on this product
    for (const popKey of POPULAR_COLOR_PRIORITY) {
      if (picked.length >= FEATURED_LIMIT) break;
      const match = options.find((o) => {
        const norm = normalizeColorKey(o);
        return norm === popKey || norm.replace(/\s*-\s*/g, "-") === popKey;
      });
      if (match) tryAdd(match);
    }

    // 5. Fallback fill in original order
    for (const opt of options) {
      if (picked.length >= FEATURED_LIMIT) break;
      tryAdd(opt);
    }

    return {
      featuredOptions: picked,
      remainingCount: Math.max(0, options.length - picked.length),
    };
  }, [options, photoOption, favoriteOption, selectedVal]);

  const groupCounts = useMemo(() => {
    const counts = { all: options.length, unis: 0, bicolores: 0, speciaux: 0 };
    for (const opt of options) {
      counts[classifyColorGroup(opt)] += 1;
    }
    return counts;
  }, [options]);

  const filteredExpandedOptions = useMemo(() => {
    const base =
      activeGroup === "all"
        ? options
        : options.filter((opt) => classifyColorGroup(opt) === activeGroup);

    // Put photo & favorite first inside the expanded grid too
    return [...base].sort((a, b) => {
      const aL = a.toLowerCase().trim();
      const bL = b.toLowerCase().trim();
      const score = (val: string) =>
        val === photoLower ? 0 : val === favLower ? 1 : 2;
      return score(aL) - score(bL);
    });
  }, [options, activeGroup, photoLower, favLower]);

  const displayedName = hoveredOpt || selectedVal || "Choisir une couleur";
  const displayedLower = displayedName.toLowerCase().trim();
  const isDisplayedFavorite = isManyOptions && !!favLower && displayedLower === favLower;
  const isDisplayedPhoto = !!photoLower && displayedLower === photoLower;

  return (
    <div className="relative flex flex-col gap-2.5 w-full">
      {/* Header Row: Label + Selected/Hovered Color Name + Palette Link */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <label className="text-xs font-bold uppercase tracking-wider text-zinc-500 font-sans">
            {label} :
          </label>
          <span className="text-xs sm:text-sm font-extrabold text-[#121212] truncate">
            {displayedName}
          </span>
          {isDisplayedFavorite && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 shrink-0">
              <Heart className="w-2.5 h-2.5 fill-rose-500 text-rose-500" />
              Coup de cœur
            </span>
          )}
          {isDisplayedPhoto && !isDisplayedFavorite && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-200 shrink-0">
              <Camera className="w-2.5 h-2.5 text-amber-600" />
              En photo
            </span>
          )}
        </div>

        {showPaletteLink && (
          <Link
            href="/palette-couleurs"
            target="_blank"
            className="text-[11px] text-[#FF5500] hover:text-[#e04800] underline font-semibold transition-colors flex items-center gap-1 font-sans shrink-0"
          >
            <Palette className="w-3 h-3" />
            Palette
          </Link>
        )}
      </div>

      {/* Primary Swatch Row (1-click visual selection) */}
      <div className="flex flex-wrap items-center gap-2.5">
        {featuredOptions.map((opt) => {
          const isSelected = selectedVal === opt;
          const optLower = opt.toLowerCase().trim();
          const isFav = isManyOptions && !!favLower && optLower === favLower;
          const isPhoto = !!photoLower && optLower === photoLower;
          const bg = getSwatchCssColor(opt);
          const light = isLightSwatch(opt);

          return (
            <button
              key={opt}
              type="button"
              onClick={() => {
                onSelect(opt);
                setIsExpanded(false);
              }}
              onMouseEnter={() => setHoveredOpt(opt)}
              onMouseLeave={() => setHoveredOpt(null)}
              aria-label={`Couleur ${opt}${isSelected ? " (sélectionnée)" : ""}`}
              aria-pressed={isSelected}
              title={opt}
              className={`group relative w-9 h-9 sm:w-10 sm:h-10 rounded-full transition-all duration-150 cursor-pointer flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5500] focus-visible:ring-offset-2 ${
                isSelected
                  ? "ring-2 ring-[#FF5500] ring-offset-2 ring-offset-white scale-105 shadow-sm"
                  : "ring-1 ring-black/15 hover:scale-110 hover:ring-black/35"
              }`}
              style={{ background: bg }}
            >
              {isSelected && (
                <Check
                  className={`w-4 h-4 stroke-[3] drop-shadow-xs ${
                    light ? "text-[#121212]" : "text-white"
                  }`}
                />
              )}

              {/* Subtle micro-badge for Coup de cœur or Photo */}
              {isFav && (
                <span
                  className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-white border border-rose-200 shadow-xs flex items-center justify-center"
                  title="Coup de cœur"
                >
                  <Heart className="w-2.5 h-2.5 fill-rose-500 text-rose-500" />
                </span>
              )}
              {!isFav && isPhoto && (
                <span
                  className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-white border border-amber-300 shadow-xs flex items-center justify-center"
                  title="Couleur en photo"
                >
                  <Camera className="w-2.5 h-2.5 text-amber-600" />
                </span>
              )}
            </button>
          );
        })}

        {/* Expand button for remaining colors */}
        {remainingCount > 0 && (
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            className={`h-9 sm:h-10 px-3.5 rounded-full border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer select-none ${
              isExpanded
                ? "bg-[#121212] text-white border-[#121212]"
                : "bg-[#FAF9F6] hover:bg-white text-[#121212] border-[#E4E4E0] hover:border-[#121212]"
            }`}
          >
            <span>
              {isExpanded ? "Masquer" : `+ ${remainingCount} couleur${remainingCount > 1 ? "s" : ""}`}
            </span>
            {isExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        )}
      </div>

      {/* Inline Expandable All-Colors Visual Grid */}
      {isExpanded && remainingCount > 0 && (
        <div className="mt-1 p-3.5 sm:p-4 rounded-2xl bg-[#FAF9F6] border border-[#E4E4E0] space-y-3">
          {/* Category Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: `Toutes (${groupCounts.all})` },
                ...(groupCounts.unis > 0
                  ? [{ id: "unis" as const, label: `Unis (${groupCounts.unis})` }]
                  : []),
                ...(groupCounts.bicolores > 0
                  ? [{ id: "bicolores" as const, label: `Bicolores & Effets (${groupCounts.bicolores})` }]
                  : []),
                ...(groupCounts.speciaux > 0
                  ? [{ id: "speciaux" as const, label: `Pailletés & Spéciaux (${groupCounts.speciaux})` }]
                  : []),
              ] as Array<{ id: ColorGroup; label: string }>
            ).map((tab) => {
              const active = activeGroup === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveGroup(tab.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#121212] text-white"
                      : "bg-white text-zinc-600 border border-[#E4E4E0] hover:border-[#121212] hover:text-[#121212]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Swatch Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-64 overflow-y-auto pr-0.5">
            {filteredExpandedOptions.map((opt) => {
              const isSelected = selectedVal === opt;
              const optLower = opt.toLowerCase().trim();
              const isFav = isManyOptions && !!favLower && optLower === favLower;
              const isPhoto = !!photoLower && optLower === photoLower;
              const bg = getSwatchCssColor(opt);

              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    onSelect(opt);
                    setIsExpanded(false);
                  }}
                  onMouseEnter={() => setHoveredOpt(opt)}
                  onMouseLeave={() => setHoveredOpt(null)}
                  className={`flex items-center gap-2 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? "bg-white border-[#FF5500] ring-1 ring-[#FF5500]/30 shadow-2xs"
                      : "bg-white/80 hover:bg-white border-[#E4E4E0] hover:border-zinc-400"
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-full border border-black/15 shrink-0 shadow-2xs"
                    style={{ background: bg }}
                  />
                  <span className="min-w-0 flex-1 flex flex-col">
                    <span
                      className={`text-[11px] leading-tight truncate ${
                        isSelected ? "font-black text-[#FF5500]" : "font-semibold text-[#121212]"
                      }`}
                    >
                      {opt}
                    </span>
                    {isFav && (
                      <span className="text-[9px] font-bold text-rose-600 flex items-center gap-0.5">
                        <Heart className="w-2 h-2 fill-rose-500 text-rose-500" /> Coup de cœur
                      </span>
                    )}
                    {!isFav && isPhoto && (
                      <span className="text-[9px] font-bold text-amber-700 flex items-center gap-0.5">
                        <Sparkles className="w-2 h-2" /> En photo
                      </span>
                    )}
                  </span>
                  {isSelected && (
                    <Check className="w-3.5 h-3.5 text-[#FF5500] shrink-0 stroke-[3]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
