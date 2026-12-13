"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  ArrowUpToLine,
  ArrowDownToLine,
  AlignVerticalJustifyCenter,
  Upload,
  RotateCcw,
  Save,
  Monitor,
  Smartphone,
  Move,
  Plus,
  X,
  Check,
  Sparkles,
} from "lucide-react";
import { useAdminTheme } from "@/app/admin/AdminThemeContext";
import {
  DEFAULT_HERO_MANIFESTE,
  HeroHorizontalAlign,
  HeroManifesteConfig,
  HeroVerticalAlign,
  normalizeHeroManifesteConfig,
  splitLineWithHighlights,
} from "@/lib/heroManifesteConfig";

const COLOR_PRESETS = [
  { label: "Vert Néon", value: "#37F785" },
  { label: "Orange Spoolio", value: "#FF5500" },
  { label: "Jaune Pop", value: "#FFE600" },
  { label: "Cyan Électrique", value: "#38BDF8" },
  { label: "Rose Pop", value: "#FF4D94" },
  { label: "Violet", value: "#A855F7" },
  { label: "Blanc", value: "#FFFFFF" },
];

export default function HeroManifesteEditor() {
  const { cls } = useAdminTheme();
  const [config, setConfig] = useState<HeroManifesteConfig>(DEFAULT_HERO_MANIFESTE);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [uploading, setUploading] = useState<boolean>(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [customToken, setCustomToken] = useState<string>("");
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">("desktop");

  // Drag-to-position state on the preview canvas
  const previewRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    originOffsetX: number;
    originOffsetY: number;
  } | null>(null);
  const [isDraggingImage, setIsDraggingImage] = useState(false);

  useEffect(() => {
    let active = true;
    const loadConfig = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/admin/hero");
        if (res.ok) {
          const data = await res.json();
          if (active && data?.config?.manifeste) {
            setConfig(normalizeHeroManifesteConfig(data.config.manifeste));
          }
        }
      } catch (err) {
        console.error("Failed to load Hero Manifeste config:", err);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadConfig();
    return () => {
      active = false;
    };
  }, []);

  const updateField = <K extends keyof HeroManifesteConfig>(
    field: K,
    value: HeroManifesteConfig[K]
  ) => {
    setConfig((prev) => ({ ...prev, [field]: value }));
  };

  const toggleHighlightToken = (token: string) => {
    const trimmed = token.trim();
    if (!trimmed) return;
    setConfig((prev) => {
      const exists = prev.highlightedWords.some(
        (w) => w.toLowerCase() === trimmed.toLowerCase()
      );
      if (exists) {
        return {
          ...prev,
          highlightedWords: prev.highlightedWords.filter(
            (w) => w.toLowerCase() !== trimmed.toLowerCase()
          ),
        };
      }
      return {
        ...prev,
        highlightedWords: [...prev.highlightedWords, trimmed],
      };
    });
  };

  const handleAddCustomToken = () => {
    const trimmed = customToken.trim();
    if (!trimmed) return;
    const exists = config.highlightedWords.some(
      (w) => w.toLowerCase() === trimmed.toLowerCase()
    );
    if (!exists) {
      updateField("highlightedWords", [...config.highlightedWords, trimmed]);
    }
    setCustomToken("");
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      const uploadedUrl = data.imageUrl || data.url || data.src;
      if (res.ok && uploadedUrl) {
        updateField("imageUrl", uploadedUrl);
        setSuccessMsg("Image téléversée ! Pensez à enregistrer pour publier.");
      } else {
        setErrorMsg(data.error || "Erreur lors du téléversement de l'image.");
      }
    } catch {
      setErrorMsg("Impossible de téléverser l'image.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/admin/hero", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ manifeste: config }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data?.config?.manifeste) {
          setConfig(normalizeHeroManifesteConfig(data.config.manifeste));
        }
        setSuccessMsg("Hero d'accueil enregistré et publié !");
      } else {
        setErrorMsg(data.error || "Erreur lors de la sauvegarde.");
      }
    } catch {
      setErrorMsg("Erreur réseau lors de la sauvegarde.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = async () => {
    if (
      !confirm(
        'Réinitialiser le Hero Manifeste par défaut ("SUPERFLU, / MAIS / BIEN FAIT.", #37F785, image par défaut) ?'
      )
    ) {
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/admin/hero", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetManifesteToDefault: true }),
      });
      const data = await res.json();
      if (res.ok) {
        setConfig(
          normalizeHeroManifesteConfig(data?.config?.manifeste || DEFAULT_HERO_MANIFESTE)
        );
        setSuccessMsg("Configuration par défaut restaurée et publiée !");
      } else {
        setErrorMsg(data.error || "Erreur lors de la réinitialisation.");
      }
    } catch {
      setErrorMsg("Erreur réseau lors de la réinitialisation.");
    } finally {
      setSaving(false);
    }
  };

  // Drag handlers for positioning the image inside the live preview
  const handleImagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingImage(true);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      originOffsetX: config.imageOffsetX,
      originOffsetY: config.imageOffsetY,
    };
  };

  const handleImagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current || !previewRef.current) return;
    const rect = previewRef.current.getBoundingClientRect();
    const dxPct = ((e.clientX - dragStateRef.current.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - dragStateRef.current.startY) / rect.height) * 100;

    const nextX = Math.round(
      Math.min(60, Math.max(-60, dragStateRef.current.originOffsetX + dxPct))
    );
    const nextY = Math.round(
      Math.min(60, Math.max(-60, dragStateRef.current.originOffsetY + dyPct))
    );

    setConfig((prev) => ({
      ...prev,
      imageOffsetX: nextX,
      imageOffsetY: nextY,
    }));
  };

  const handleImagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current) {
      e.currentTarget.releasePointerCapture(e.pointerId);
      dragStateRef.current = null;
      setIsDraggingImage(false);
    }
  };

  const lines = config.headline.split(/\r?\n/);

  const previewAlignClass =
    config.horizontalAlign === "center"
      ? "text-center"
      : config.horizontalAlign === "right"
      ? "text-right"
      : "text-left";

  const previewJustifyClass =
    config.verticalAlign === "top"
      ? "justify-start pt-10"
      : config.verticalAlign === "bottom"
      ? "justify-end pb-8"
      : previewMode === "mobile"
      ? "justify-start pt-16"
      : "justify-center pt-10 pb-8";

  if (loading) {
    return (
      <div
        className={`${cls.cardBg} border ${cls.border} rounded-3xl p-12 text-center text-xs ${cls.textMuted} uppercase tracking-widest font-bold`}
      >
        Chargement de la configuration du Hero...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
      {/* LEFT PANEL: CONTROLS (6 columns) */}
      <div className="xl:col-span-6 space-y-6">
        {/* Card 1: Phrase & Mots colorés */}
        <div className={`${cls.cardBg} border ${cls.border} rounded-3xl p-6 space-y-5`}>
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E4E4E0]">
            <div>
              <h2 className={`text-base font-black uppercase tracking-tight ${cls.textMain}`}>
                1. Texte & Mots colorés
              </h2>
              <p className={`text-xs ${cls.textMuted} mt-0.5`}>
                Saisissez votre slogan (une ligne par retour à la ligne), puis cliquez sur les mots à colorer.
              </p>
            </div>
            <Sparkles className="w-4 h-4 text-[#FF5500] shrink-0" />
          </div>

          {/* Headline textarea */}
          <div className="flex flex-col gap-1.5">
            <label className={`text-[11px] font-bold uppercase tracking-wider ${cls.textMuted}`}>
              Phrase du Hero (H1)
            </label>
            <textarea
              rows={3}
              required
              value={config.headline}
              onChange={(e) => updateField("headline", e.target.value)}
              placeholder={"SUPERFLU,\nMAIS\nBIEN FAIT."}
              className={`p-3.5 border rounded-2xl text-sm font-black uppercase tracking-tight leading-snug outline-none transition-colors ${cls.inputBg} ${cls.border} ${cls.textMain} focus:border-[#FF5500]`}
            />
            <span className={`text-[11px] ${cls.textMuted}`}>
              Astuce : chaque retour à la ligne crée une nouvelle ligne visuelle dans le H1.
            </span>
          </div>

          {/* Subtitle input */}
          <div className="flex flex-col gap-1.5">
            <label className={`text-[11px] font-bold uppercase tracking-wider ${cls.textMuted}`}>
              Sous-titre (en petit sous la phrase principale)
            </label>
            <input
              type="text"
              value={config.subtitle}
              onChange={(e) => updateField("subtitle", e.target.value)}
              placeholder="L'atelier d'objets pop qui ont une tronche. Faits dans le Nord."
              className={`h-11 px-3.5 border rounded-xl text-xs font-medium outline-none transition-colors ${cls.inputBg} ${cls.border} ${cls.textMain} focus:border-[#FF5500]`}
            />
            <span className={`text-[11px] ${cls.textMuted}`}>
              Laissez vide pour masquer le sous-titre.
            </span>
          </div>

          {/* Interactive word / line picker */}
          <div className="flex flex-col gap-2.5">
            <label className={`text-[11px] font-bold uppercase tracking-wider ${cls.textMuted}`}>
              Cliquez sur les mots ou lignes à colorer
            </label>
            <div className="space-y-2 p-3.5 rounded-2xl bg-[#FAF9F6] border border-[#E4E4E0]">
              {lines.map((line, lineIdx) => {
                const trimmedLine = line.trim();
                if (!trimmedLine) return null;
                const words = trimmedLine.split(/\s+/).filter(Boolean);
                const isWholeLineSelected = config.highlightedWords.some(
                  (w) => w.toLowerCase() === trimmedLine.toLowerCase()
                );

                return (
                  <div
                    key={lineIdx}
                    className="flex flex-wrap items-center gap-1.5 pb-2 last:pb-0 border-b last:border-b-0 border-[#E4E4E0]"
                  >
                    <span className="text-[10px] font-mono font-bold text-zinc-400 mr-1">
                      L{lineIdx + 1}
                    </span>
                    {words.length > 1 && (
                      <button
                        type="button"
                        onClick={() => toggleHighlightToken(trimmedLine)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer border ${
                          isWholeLineSelected
                            ? "bg-[#121212] text-white border-[#121212]"
                            : "bg-white text-zinc-600 border-[#E4E4E0] hover:border-[#121212]"
                        }`}
                      >
                        Toute la ligne
                      </button>
                    )}
                    {words.map((word, wIdx) => {
                      const isWordSelected =
                        isWholeLineSelected ||
                        config.highlightedWords.some(
                          (w) => w.toLowerCase() === word.toLowerCase()
                        );
                      return (
                        <button
                          key={`${lineIdx}-${wIdx}`}
                          type="button"
                          onClick={() => toggleHighlightToken(word)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-black uppercase tracking-tight transition-all cursor-pointer border flex items-center gap-1 ${
                            isWordSelected
                              ? "bg-[#121212] border-[#121212] shadow-sm"
                              : "bg-white text-[#121212] border-[#E4E4E0] hover:border-[#FF5500]"
                          }`}
                          style={isWordSelected ? { color: config.accentColor } : undefined}
                        >
                          <span>{word}</span>
                          {isWordSelected && <Check className="w-3 h-3" />}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {/* Active highlighted tokens + custom add */}
            <div className="flex flex-wrap items-center gap-1.5">
              {config.highlightedWords.map((token) => (
                <span
                  key={token}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#121212] text-xs font-bold"
                  style={{ color: config.accentColor }}
                >
                  <span>{token}</span>
                  <button
                    type="button"
                    onClick={() => toggleHighlightToken(token)}
                    className="text-white/70 hover:text-white cursor-pointer"
                    aria-label={`Retirer ${token}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {config.highlightedWords.length === 0 && (
                <span className="text-[11px] text-zinc-400 italic">
                  Aucun mot coloré sélectionné.
                </span>
              )}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={customToken}
                onChange={(e) => setCustomToken(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddCustomToken();
                  }
                }}
                placeholder="Ajouter un mot ou une expression exacte..."
                className={`flex-1 h-10 border rounded-xl px-3 text-xs outline-none transition-colors ${cls.inputBg} ${cls.border} ${cls.textMain} focus:border-[#FF5500]`}
              />
              <button
                type="button"
                onClick={handleAddCustomToken}
                className="h-10 px-3.5 rounded-xl border border-[#E4E4E0] bg-white hover:border-[#121212] text-[#121212] text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ajouter</span>
              </button>
            </div>
          </div>

          {/* Accent color picker */}
          <div className="flex flex-col gap-2 pt-2 border-t border-[#E4E4E0]">
            <label className={`text-[11px] font-bold uppercase tracking-wider ${cls.textMuted}`}>
              Couleur des mots mis en avant
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={config.accentColor}
                  onChange={(e) => updateField("accentColor", e.target.value)}
                  className="w-10 h-10 rounded-xl border border-[#E4E4E0] bg-white p-0.5 cursor-pointer"
                  aria-label="Sélecteur de couleur"
                />
                <input
                  type="text"
                  value={config.accentColor}
                  onChange={(e) => updateField("accentColor", e.target.value)}
                  placeholder="#37F785"
                  className={`w-28 h-10 border rounded-xl px-3 text-xs font-mono font-bold uppercase outline-none ${cls.inputBg} ${cls.border} ${cls.textMain} focus:border-[#FF5500]`}
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 ml-auto">
                {COLOR_PRESETS.map((preset) => {
                  const active =
                    config.accentColor.toLowerCase() === preset.value.toLowerCase();
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => updateField("accentColor", preset.value)}
                      title={`${preset.label} (${preset.value})`}
                      className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                        active
                          ? "border-[#121212] scale-110 ring-2 ring-[#FF5500]/30"
                          : "border-[#E4E4E0] hover:scale-105"
                      }`}
                      style={{ backgroundColor: preset.value }}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Alignement */}
        <div className={`${cls.cardBg} border ${cls.border} rounded-3xl p-6 space-y-4`}>
          <div className="pb-3 border-b border-[#E4E4E0]">
            <h2 className={`text-base font-black uppercase tracking-tight ${cls.textMain}`}>
              2. Alignement du texte
            </h2>
            <p className={`text-xs ${cls.textMuted} mt-0.5`}>
              Choisissez la position horizontale et verticale du slogan dans le bandeau.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Horizontal Alignment */}
            <div className="flex flex-col gap-2">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${cls.textMuted}`}>
                Alignement horizontal
              </span>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#FAF9F6] border border-[#E4E4E0]">
                {(
                  [
                    { value: "left", label: "Gauche", Icon: AlignLeft },
                    { value: "center", label: "Centré", Icon: AlignCenter },
                    { value: "right", label: "Droite", Icon: AlignRight },
                  ] as Array<{
                    value: HeroHorizontalAlign;
                    label: string;
                    Icon: React.ComponentType<{ className?: string }>;
                  }>
                ).map(({ value, label, Icon }) => {
                  const active = config.horizontalAlign === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => updateField("horizontalAlign", value)}
                      className={`h-10 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        active
                          ? "bg-[#121212] text-white shadow-sm"
                          : "text-zinc-600 hover:bg-white hover:text-[#121212]"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Vertical Alignment */}
            <div className="flex flex-col gap-2">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${cls.textMuted}`}>
                Alignement vertical
              </span>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#FAF9F6] border border-[#E4E4E0]">
                {(
                  [
                    { value: "top", label: "Haut", Icon: ArrowUpToLine },
                    { value: "center", label: "Milieu", Icon: AlignVerticalJustifyCenter },
                    { value: "bottom", label: "Bas", Icon: ArrowDownToLine },
                  ] as Array<{
                    value: HeroVerticalAlign;
                    label: string;
                    Icon: React.ComponentType<{ className?: string }>;
                  }>
                ).map(({ value, label, Icon }) => {
                  const active = config.verticalAlign === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => updateField("verticalAlign", value)}
                      className={`h-10 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        active
                          ? "bg-[#121212] text-white shadow-sm"
                          : "text-zinc-600 hover:bg-white hover:text-[#121212]"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Card 3: Image de droite & positionnement */}
        <div className={`${cls.cardBg} border ${cls.border} rounded-3xl p-6 space-y-5`}>
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E4E4E0]">
            <div>
              <h2 className={`text-base font-black uppercase tracking-tight ${cls.textMain}`}>
                3. Image de droite & Positionnement
              </h2>
              <p className={`text-xs ${cls.textMuted} mt-0.5`}>
                Uploadez un visuel (idéalement PNG/WebP détouré), puis ajustez sa position ou glissez-le dans l'aperçu.
              </p>
            </div>
            <Move className="w-4 h-4 text-[#FF5500] shrink-0" />
          </div>

          {/* Image Upload & URL */}
          <div className="space-y-3">
            <div className="flex flex-col gap-1.5">
              <label className={`text-[11px] font-bold uppercase tracking-wider ${cls.textMuted}`}>
                Visuel Hero (URL ou Upload)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={config.imageUrl}
                  onChange={(e) => updateField("imageUrl", e.target.value)}
                  placeholder="/images/hero/hero-objet.webp"
                  className={`flex-1 h-11 border rounded-xl px-3 text-xs outline-none transition-colors ${cls.inputBg} ${cls.border} ${cls.textMain} focus:border-[#FF5500]`}
                />
                <label className="h-11 px-4 rounded-xl bg-[#121212] hover:bg-[#FF5500] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageUpload}
                    disabled={uploading}
                  />
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? "Envoi..." : "Uploader"}</span>
                </label>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className={`text-[11px] font-bold uppercase tracking-wider ${cls.textMuted}`}>
                Texte alternatif (SEO / Accessibilité)
              </label>
              <input
                type="text"
                value={config.imageAlt}
                onChange={(e) => updateField("imageAlt", e.target.value)}
                placeholder="Objet Spoolio imprimé en 3D"
                className={`h-10 border rounded-xl px-3 text-xs outline-none transition-colors ${cls.inputBg} ${cls.border} ${cls.textMain} focus:border-[#FF5500]`}
              />
            </div>
          </div>

          {/* Sliders X, Y, Scale */}
          <div className="space-y-4 p-4 rounded-2xl bg-[#FAF9F6] border border-[#E4E4E0]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-600">
                Réglage précis de l'image
              </span>
              <button
                type="button"
                onClick={() =>
                  setConfig((prev) => ({
                    ...prev,
                    imageOffsetX: 0,
                    imageOffsetY: 0,
                    imageScale: 100,
                  }))
                }
                className="text-[11px] font-bold text-[#FF5500] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Réinitialiser la position</span>
              </button>
            </div>

            {/* Horizontal offset */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-zinc-700">Décalage horizontal (X)</span>
                <span className="font-mono font-bold text-[#121212]">
                  {config.imageOffsetX > 0 ? `+${config.imageOffsetX}%` : `${config.imageOffsetX}%`}
                </span>
              </div>
              <input
                type="range"
                min={-60}
                max={60}
                step={1}
                value={config.imageOffsetX}
                onChange={(e) => updateField("imageOffsetX", Number(e.target.value))}
                className="w-full accent-[#FF5500] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-zinc-400">
                <span>Plus à gauche</span>
                <span>Défaut (0%)</span>
                <span>Plus à droite</span>
              </div>
            </div>

            {/* Vertical offset */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-zinc-700">Décalage vertical (Y)</span>
                <span className="font-mono font-bold text-[#121212]">
                  {config.imageOffsetY > 0 ? `+${config.imageOffsetY}%` : `${config.imageOffsetY}%`}
                </span>
              </div>
              <input
                type="range"
                min={-60}
                max={60}
                step={1}
                value={config.imageOffsetY}
                onChange={(e) => updateField("imageOffsetY", Number(e.target.value))}
                className="w-full accent-[#FF5500] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-zinc-400">
                <span>Plus haut</span>
                <span>Défaut (0%)</span>
                <span>Plus bas</span>
              </div>
            </div>

            {/* Scale */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-zinc-700">Taille / Zoom de l'image</span>
                <span className="font-mono font-bold text-[#121212]">{config.imageScale}%</span>
              </div>
              <input
                type="range"
                min={40}
                max={180}
                step={1}
                value={config.imageScale}
                onChange={(e) => updateField("imageScale", Number(e.target.value))}
                className="w-full accent-[#FF5500] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-zinc-400">
                <span>40%</span>
                <span>100% (Défaut)</span>
                <span>180%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Feedback & Submit Actions */}
        {errorMsg && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
            {successMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="flex-1 h-12 px-6 rounded-2xl bg-[#FF5500] hover:bg-[#e04800] disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "Enregistrement..." : "Enregistrer & Publier le Hero"}</span>
          </button>

          <button
            type="button"
            onClick={handleResetDefault}
            disabled={saving}
            className={`h-12 px-4 rounded-2xl border ${cls.border} ${cls.cardBg} ${cls.textMain} hover:border-[#121212] text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser</span>
          </button>
        </div>
      </div>

      {/* RIGHT PANEL: LIVE INTERACTIVE PREVIEW (6 columns, sticky) */}
      <div className="xl:col-span-6 xl:sticky xl:top-6 space-y-4">
        <div className={`${cls.cardBg} border ${cls.border} rounded-3xl p-5 space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className={`text-sm font-black uppercase tracking-tight ${cls.textMain}`}>
                Aperçu en direct
              </h3>
              <p className={`text-[11px] ${cls.textMuted}`}>
                Glissez l'image directement dans l'aperçu pour la positionner.
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#FAF9F6] border border-[#E4E4E0]">
              <button
                type="button"
                onClick={() => setPreviewMode("desktop")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  previewMode === "desktop"
                    ? "bg-[#121212] text-white"
                    : "text-zinc-600 hover:text-[#121212]"
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode("mobile")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  previewMode === "mobile"
                    ? "bg-[#121212] text-white"
                    : "text-zinc-600 hover:text-[#121212]"
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile (375px)</span>
              </button>
            </div>
          </div>

          {/* Live Hero Preview Frame */}
          <div className="flex justify-center bg-[#FAF9F6] border border-[#E4E4E0] rounded-2xl p-3 overflow-hidden">
            <div
              ref={previewRef}
              className={`no-invert relative bg-[#0D0D0D] text-white overflow-hidden rounded-xl flex flex-col transition-all duration-300 select-none ${previewJustifyClass} ${
                previewMode === "mobile"
                  ? "w-[375px] max-w-full h-[600px]"
                  : "w-full aspect-[16/10] min-h-[380px]"
              }`}
            >
              {/* Mock header bar */}
              <div className="absolute top-0 inset-x-0 z-30 h-11 px-4 flex items-center justify-between bg-white/95 text-[#121212] border-b border-[#E4E4E0]">
                <span className="font-be-vietnam font-black text-xs tracking-tight uppercase">
                  SPOOLIO
                </span>
                <div className="flex items-center gap-2 text-[9px] font-bold text-zinc-400 uppercase">
                  <span>Boutique</span>
                  <span>Univers</span>
                  <span>Panier</span>
                </div>
              </div>

              {/* Headline */}
              <div
                className={`relative z-20 w-full px-5 sm:px-7 pointer-events-none ${previewAlignClass}`}
              >
                <div
                  className={`font-be-vietnam font-black uppercase text-white leading-[1.02] tracking-[-0.04em] ${
                    previewMode === "mobile"
                      ? "text-[54px]"
                      : "text-[clamp(36px,4.8vw,68px)]"
                  }`}
                  style={{ textShadow: "0 0 24px rgba(0, 0, 0, 0.6)" }}
                >
                  {lines.map((line, lineIdx) => {
                    const segments = splitLineWithHighlights(line, config.highlightedWords);
                    const isLastLine = lines.length > 1 && lineIdx === lines.length - 1;
                    return (
                      <span
                        key={lineIdx}
                        className={`block ${isLastLine ? "mt-[0.04em]" : ""}`}
                      >
                        {segments.map((seg, segIdx) =>
                          seg.highlighted ? (
                            <span key={segIdx} style={{ color: config.accentColor }}>
                              {seg.text}
                            </span>
                          ) : (
                            <span key={segIdx}>{seg.text}</span>
                          )
                        )}
                      </span>
                    );
                  })}
                </div>
                {config.subtitle?.trim() && (
                  <p
                    className={`mt-3 font-be-vietnam font-medium text-white/75 leading-relaxed ${
                      previewMode === "mobile" ? "text-xs" : "text-xs sm:text-sm max-w-md"
                    } ${
                      config.horizontalAlign === "center"
                        ? "mx-auto"
                        : config.horizontalAlign === "right"
                        ? "ml-auto"
                        : ""
                    }`}
                    style={{ textShadow: "0 2px 12px rgba(0, 0, 0, 0.75)" }}
                  >
                    {config.subtitle}
                  </p>
                )}
              </div>

              {/* Draggable Right Object Image */}
              {config.imageUrl && (
                <div
                  onPointerDown={handleImagePointerDown}
                  onPointerMove={handleImagePointerMove}
                  onPointerUp={handleImagePointerUp}
                  onPointerCancel={handleImagePointerUp}
                  title="Glissez pour repositionner l'image"
                  className={`absolute z-10 touch-none ${
                    previewMode === "mobile"
                      ? "right-[-18%] bottom-[-14%]"
                      : "right-[-16%] bottom-[-24%]"
                  } ${isDraggingImage ? "cursor-grabbing" : "cursor-grab"}`}
                  style={{
                    transform: `translate(${config.imageOffsetX}%, ${config.imageOffsetY}%) scale(${
                      config.imageScale / 100
                    })`,
                  }}
                >
                  <img
                    src={config.imageUrl}
                    alt={config.imageAlt}
                    draggable={false}
                    className={`h-auto object-contain [filter:drop-shadow(0_20px_30px_rgba(0,0,0,0.75))] ${
                      previewMode === "mobile" ? "w-[390px] max-w-none" : "w-[440px] max-w-[68vw]"
                    } ${
                      isDraggingImage ? "ring-2 ring-[#FF5500] ring-dashed rounded-xl" : ""
                    }`}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-zinc-500 px-1">
            <span>
              Position : <strong className="font-mono text-[#121212]">X {config.imageOffsetX}%</strong> ·{" "}
              <strong className="font-mono text-[#121212]">Y {config.imageOffsetY}%</strong> ·{" "}
              <strong className="font-mono text-[#121212]">Zoom {config.imageScale}%</strong>
            </span>
            <span>
              Alignement :{" "}
              <strong className="text-[#121212]">
                {config.horizontalAlign} / {config.verticalAlign}
              </strong>
            </span>
          </div>
        </div>
      </div>
    </form>
  );
}
