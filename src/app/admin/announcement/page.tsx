"use client";

import { useState, useEffect } from "react";
import { Palmtree, Sparkles, Save, CheckCircle2, AlertCircle, ArrowRight, Eye, RefreshCw, X } from "lucide-react";
import { AnnouncementBannerConfig, DEFAULT_BANNER_CONFIG } from "@/app/api/announcement-banner/route";

const GRADIENT_OPTIONS = [
  {
    id: "spoolio-orange",
    name: "Orange Spoolio (Signature Atelier)",
    value: "from-[#ff4f00] via-[#ff6800] to-[#ff4f00]",
    previewBg: "bg-gradient-to-r from-[#ff4f00] via-[#ff6800] to-[#ff4f00]",
  },
  {
    id: "dark-sleek",
    name: "Sombre Chic (Signature Information)",
    value: "from-[#12131c] via-[#1c1e2d] to-[#12131c]",
    previewBg: "bg-gradient-to-r from-[#12131c] via-[#1c1e2d] to-[#12131c]",
  },
  {
    id: "cyber",
    name: "Cyber Neon (Violet & Rose)",
    value: "from-indigo-600 via-purple-600 to-pink-600",
    previewBg: "bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600",
  },
  {
    id: "emerald",
    name: "Émeraude Bio (Vert & Cyan)",
    value: "from-emerald-600 via-teal-600 to-cyan-600",
    previewBg: "bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600",
  },
  {
    id: "ocean",
    name: "Ocean Blue (Bleu & Turquoise)",
    value: "from-blue-600 via-cyan-600 to-teal-500",
    previewBg: "bg-gradient-to-r from-blue-600 via-cyan-600 to-teal-500",
  },
  {
    id: "dark-luxe",
    name: "Dark Luxe (Noir Sleek & Mat)",
    value: "from-slate-900 via-zinc-900 to-black",
    previewBg: "bg-gradient-to-r from-slate-900 via-zinc-900 to-black",
  },
];

export default function AdminAnnouncementPage() {
  const [config, setConfig] = useState<AnnouncementBannerConfig>(DEFAULT_BANNER_CONFIG);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/announcement-banner");
        if (!cancelled && res.ok) {
          const data = await res.json();
          if (data.config) {
            setConfig(data.config);
          }
        }
      } catch (e) {
        console.error("Error fetching banner config:", e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/admin/announcement-banner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setStatusMessage({ type: "success", text: "Configuration enregistrée et appliquée sur l'ensemble du site !" });
      } else {
        setStatusMessage({ type: "error", text: data.error || "Une erreur s'est produite lors de l'enregistrement." });
      }
    } catch (e: unknown) {
      setStatusMessage({
        type: "error",
        text: e instanceof Error ? e.message : "Erreur réseau lors de la sauvegarde.",
      });
    } finally {
      setSaving(false);
    }
  };

  const applyPresetVacation = () => {
    setConfig({
      enabled: true,
      badgeText: "Vacances",
      message: "Spoolio prend quelques jours de vacances, les imprimantes reprennent du service à partir du 29 Août !",
      buttonText: "",
      buttonLink: "",
      bgGradient: "from-[#12131c] via-[#1c1e2d] to-[#12131c]",
      dismissible: true,
    });
  };

  const applyPresetPromo = () => {
    setConfig({
      enabled: true,
      badgeText: "Offre Spéciale",
      message: "Profitez de 15% de réduction sur tous les fidgets avec le code SPOOLIO15 !",
      buttonText: "Profiter de l'offre",
      buttonLink: "/boutique",
      bgGradient: "from-indigo-600 via-purple-600 to-pink-600",
      dismissible: true,
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <RefreshCw className="w-8 h-8 text-[#FF5500] animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-8 font-sans text-zinc-900">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E4E4E0] pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-[#FF5500]">
            <Sparkles className="w-4 h-4" />
            <span>Contenu &amp; Apparence</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black font-antonio uppercase tracking-wide text-zinc-950 mt-1">
            Bandeau Haut de Page
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Gérez le bandeau d&apos;information affiché tout en haut du site (vacances, promotions, annonces).
          </p>
        </div>

        {/* Quick Presets */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={applyPresetVacation}
            className="px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-100 text-xs font-semibold text-zinc-800 border border-[#E4E4E0] shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Palmtree className="w-3.5 h-3.5 text-amber-600" />
            <span>Preset Vacances</span>
          </button>
          <button
            type="button"
            onClick={applyPresetPromo}
            className="px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-100 text-xs font-semibold text-zinc-800 border border-[#E4E4E0] shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-600" />
            <span>Preset Promo</span>
          </button>
        </div>
      </div>

      {/* Live Preview Box */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-mono font-bold uppercase text-zinc-600 tracking-wider">
          <span className="flex items-center gap-1.5">
            <Eye className="w-4 h-4 text-emerald-600" />
            <span>Prévisualisation en direct</span>
          </span>
          <span className={config.enabled ? "text-emerald-700" : "text-amber-600"}>
            ● {config.enabled ? "Actif sur le site" : "Masqué sur le site"}
          </span>
        </div>

        <div className="rounded-2xl border border-[#E4E4E0] p-4 bg-white shadow-xs overflow-hidden">
          {config.enabled ? (
            <div className={`w-full rounded-xl bg-gradient-to-r ${config.bgGradient || "from-[#ff4f00] via-[#ff6800] to-[#ff4f00]"} text-white py-1.5 px-4 flex items-center justify-between gap-2 text-xs font-medium shadow-sm transition-all`}>
              <div className="mx-auto flex items-center justify-center gap-2 text-center flex-1 min-w-0">
                {config.badgeText && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-black uppercase tracking-wider shrink-0">
                    <Palmtree className="w-3 h-3 text-amber-200" />
                    <span>{config.badgeText}</span>
                  </span>
                )}

                <p className="truncate leading-tight font-sans">
                  {config.message || "Votre message d'annonce ici..."}
                </p>

                {config.buttonText && config.buttonLink && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white text-gray-900 font-bold text-[10px] shadow-xs shrink-0 ml-1">
                    <span>{config.buttonText}</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                )}
              </div>

              {config.dismissible && (
                <div className="p-0.5 rounded-full hover:bg-white/20 text-white/80 shrink-0">
                  <X className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          ) : (
            <div className="py-3 text-center text-xs font-mono text-zinc-500 uppercase tracking-widest border border-dashed border-zinc-300 bg-zinc-50 rounded-xl">
              [ Le bandeau est actuellement désactivé ]
            </div>
          )}
        </div>
      </div>

      {/* Form Settings */}
      <form onSubmit={handleSave} className="space-y-6 bg-white border border-[#E4E4E0] rounded-3xl p-6 sm:p-8 shadow-sm">
        {statusMessage && (
          <div className={`p-4 rounded-xl flex items-center gap-3 text-sm font-medium border ${statusMessage.type === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-800"}`}>
            {statusMessage.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Global Activation Toggle */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-[#FAF9F6] border border-[#E4E4E0]">
          <div>
            <h3 className="text-sm font-bold text-zinc-950">Afficher le bandeau sur le site</h3>
            <p className="text-xs text-zinc-600 mt-0.5">
              Active ou désactive l&apos;affichage du bandeau tout en haut du site.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfig({ ...config, enabled: !config.enabled })}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${config.enabled ? "bg-[#FF5500]" : "bg-zinc-300"}`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${config.enabled ? "translate-x-5" : "translate-x-0"}`}
            />
          </button>
        </div>

        {/* Form Fields Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Badge Text */}
          <div>
            <label className="block text-xs font-mono font-bold uppercase tracking-wider text-zinc-700 mb-2">
              Texte du Badge (optionnel)
            </label>
            <input
              type="text"
              value={config.badgeText}
              onChange={(e) => setConfig({ ...config, badgeText: e.target.value })}
              placeholder="ex. Vacances, Info, Promo"
              className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 text-sm focus:outline-none focus:border-[#FF5500] focus:bg-white transition-colors"
            />
          </div>

          {/* Theme Gradient Selector */}
          <div>
            <label className="block text-xs font-mono font-bold uppercase tracking-wider text-zinc-700 mb-2">
              Couleur &amp; Style du Dégradé
            </label>
            <select
              value={config.bgGradient || "from-[#ff4f00] via-[#ff6800] to-[#ff4f00]"}
              onChange={(e) => setConfig({ ...config, bgGradient: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 text-sm focus:outline-none focus:border-[#FF5500] focus:bg-white transition-colors"
            >
              {GRADIENT_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.value} className="bg-white text-zinc-900">
                  {opt.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Message Content */}
        <div>
          <label className="block text-xs font-mono font-bold uppercase tracking-wider text-zinc-700 mb-2">
            Message d&apos;Information
          </label>
          <textarea
            rows={3}
            value={config.message}
            onChange={(e) => setConfig({ ...config, message: e.target.value })}
            placeholder="Entrez le texte qui sera affiché dans le bandeau..."
            className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 text-sm focus:outline-none focus:border-[#FF5500] focus:bg-white transition-colors leading-relaxed"
          />
        </div>

        {/* CTA Button & Link */}
        <div className="border-t border-[#E4E4E0] pt-6 space-y-4">
          <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-[#FF5500] flex items-center gap-1.5">
            <ArrowRight className="w-3.5 h-3.5" />
            <span>Bouton d&apos;action (CTA) Optionnel</span>
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                Texte du bouton
              </label>
              <input
                type="text"
                value={config.buttonText || ""}
                onChange={(e) => setConfig({ ...config, buttonText: e.target.value })}
                placeholder="ex. Voir la boutique, En savoir plus"
                className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 text-sm focus:outline-none focus:border-[#FF5500] focus:bg-white transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                Lien cible du bouton
              </label>
              <input
                type="text"
                value={config.buttonLink || ""}
                onChange={(e) => setConfig({ ...config, buttonLink: e.target.value })}
                placeholder="ex. /boutique ou https://..."
                className="w-full px-4 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 placeholder:text-zinc-400 text-sm focus:outline-none focus:border-[#FF5500] focus:bg-white transition-colors"
              />
            </div>
          </div>
        </div>

        {/* Options */}
        <div className="border-t border-[#E4E4E0] pt-6 flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-zinc-950">Bouton de fermeture (X)</h4>
            <p className="text-xs text-zinc-600 mt-0.5">
              Permet aux visiteurs de masquer le bandeau durant leur session.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfig({ ...config, dismissible: !config.dismissible })}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${config.dismissible ? "bg-[#FF5500]" : "bg-zinc-300"}`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${config.dismissible ? "translate-x-5" : "translate-x-0"}`}
            />
          </button>
        </div>

        {/* Submit */}
        <div className="pt-4 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-xl bg-[#FF5500] hover:bg-[#e04500] text-white font-bold text-sm transition-all shadow-md hover:scale-[1.02] flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Enregistrement...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Enregistrer la configuration</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
