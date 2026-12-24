"use client";

import React, { useEffect, useState } from "react";
import { Upload, Plus, Trash2, Save, Eye, EyeOff, Shuffle, Check, Loader2 } from "lucide-react";
import { useAdminTheme } from "@/app/admin/AdminThemeContext";

export interface HeroCouleursImageItem {
  id: string;
  url: string;
  alt: string;
  active: boolean;
}

export default function HeroCouleursEditor() {
  const { cls } = useAdminTheme();
  const [images, setImages] = useState<HeroCouleursImageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [newUrl, setNewUrl] = useState("");
  const [newAlt, setNewAlt] = useState("");
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/admin/hero-couleurs");
        if (res.ok) {
          const data = await res.json();
          if (active && Array.isArray(data.images)) {
            setImages(data.images);
          }
        }
      } catch {
        if (active) setErrorMsg("Impossible de charger la liste locale des images.");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const added: HeroCouleursImageItem[] = [];
      for (const file of Array.from(files)) {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/admin/hero-couleurs", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok || !data.url) {
          throw new Error(data.error || "Erreur lors de l'import local.");
        }

        const label = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
        added.push({
          id: `hero-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          url: data.url,
          alt: label ? `${label} — Spoolio` : "Objet Spoolio imprimé en 3D",
          active: true,
        });
      }

      if (added.length > 0) {
        setImages((prev) => [...prev, ...added]);
        setSuccessMsg(
          added.length > 1
            ? `${added.length} images ajoutées en local. Cliquez sur « Enregistrer » pour valider.`
            : "Image ajoutée en local. Cliquez sur « Enregistrer » pour valider."
        );
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Erreur lors de l'import.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleAddByUrl = () => {
    const cleanUrl = newUrl.trim();
    if (!cleanUrl) return;
    if (
      !cleanUrl.startsWith("/") &&
      !cleanUrl.startsWith("https://") &&
      !cleanUrl.startsWith("http://")
    ) {
      setErrorMsg("Le chemin doit commencer par / (ex: /images/hero/...) ou https://.");
      return;
    }

    setErrorMsg(null);
    setImages((prev) => [
      ...prev,
      {
        id: `hero-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        url: cleanUrl,
        alt: newAlt.trim() || "Objet Spoolio imprimé en 3D",
        active: true,
      },
    ]);
    setNewUrl("");
    setNewAlt("");
  };

  const handleToggleActive = (id: string) => {
    setImages((prev) =>
      prev.map((img) => (img.id === id ? { ...img, active: !img.active } : img))
    );
  };

  const handleUpdateAlt = (id: string, alt: string) => {
    setImages((prev) =>
      prev.map((img) => (img.id === id ? { ...img, alt } : img))
    );
  };

  const handleRemove = (id: string) => {
    if (images.length <= 1) {
      setErrorMsg("Conservez au moins une image pour le hero.");
      return;
    }
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const handleSave = async () => {
    const activeCount = images.filter((img) => img.active).length;
    if (activeCount === 0) {
      setErrorMsg("Activez au moins une image avant d'enregistrer.");
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/admin/hero-couleurs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ images }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Erreur lors de la sauvegarde.");
      }
      if (Array.isArray(data.images)) {
        setImages(data.images);
      }
      setSuccessMsg(
        `Enregistré en local (${activeCount} image${activeCount > 1 ? "s" : ""} active${activeCount > 1 ? "s" : ""} en rotation aléatoire).`
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Erreur lors de la sauvegarde.");
    } finally {
      setSaving(false);
    }
  };

  const activeCount = images.filter((img) => img.active).length;

  return (
    <div className="space-y-6 font-sans">
      {/* Bandeau d'info stockage local */}
      <div className="rounded-2xl bg-[#FAF9F6] border border-[#E4E4E0] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FF5500]/10 border border-[#FF5500]/25 text-[#FF5500] text-[11px] font-bold uppercase tracking-wider">
              <Shuffle className="w-3.5 h-3.5" />
              Rotation aléatoire au refresh
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
              Stockage JSON local · Base prod en lecture seule
            </span>
          </div>
          <p className="text-xs text-zinc-600">
            Ajoutez vos objets détourés (PNG ou WebP sur fond transparent). À chaque rafraîchissement de la home, une image active différente est tirée au sort.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving || loading}
          className="h-11 px-6 rounded-xl bg-[#0D0D0D] hover:bg-[#FF5500] disabled:opacity-50 text-white text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>Enregistrer ({activeCount} active{activeCount > 1 ? "s" : ""})</span>
        </button>
      </div>

      {successMsg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-bold text-emerald-900 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-bold text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Zone d'ajout : Upload local ou chemin URL */}
      <div className={`${cls.cardBg} border ${cls.border} rounded-2xl p-5 space-y-4`}>
        <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-end">
          {/* Import fichier local */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
              Importer depuis votre ordinateur (local)
            </span>
            <label className="h-11 px-5 rounded-xl bg-[#FF5500] hover:bg-[#e64b00] text-white text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors">
              <input
                type="file"
                accept="image/png,image/webp,image/jpeg,image/avif"
                multiple
                className="hidden"
                onChange={handleFileUpload}
                disabled={uploading}
              />
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span>{uploading ? "Import en cours..." : "Importer PNG / WebP"}</span>
            </label>
          </div>

          <div className="hidden md:block w-px h-10 bg-[#E4E4E0] self-end" />

          {/* Ajout par chemin local */}
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-6 flex flex-col gap-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                Ou ajouter un chemin d&apos;image existant
              </label>
              <input
                type="text"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="/images/hero/mon-objet.webp"
                className="h-11 px-3.5 rounded-xl bg-[#FAF9F6] border border-[#E4E4E0] focus:bg-white focus:border-[#0D0D0D] text-xs text-[#0D0D0D] outline-none"
              />
            </div>
            <div className="sm:col-span-4 flex flex-col gap-1.5">
              <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                Texte alternatif (SEO)
              </label>
              <input
                type="text"
                value={newAlt}
                onChange={(e) => setNewAlt(e.target.value)}
                placeholder="Ex : Monstre pop Spoolio"
                className="h-11 px-3.5 rounded-xl bg-[#FAF9F6] border border-[#E4E4E0] focus:bg-white focus:border-[#0D0D0D] text-xs text-[#0D0D0D] outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="button"
                onClick={handleAddByUrl}
                disabled={!newUrl.trim()}
                className="w-full h-11 px-3 rounded-xl bg-[#0D0D0D] hover:bg-[#FF5500] disabled:opacity-40 text-white text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Ajouter</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Grille des images configurées */}
      {loading ? (
        <div className="py-12 text-center text-xs font-bold uppercase tracking-wider text-zinc-400">
          Chargement des images locales...
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {images.map((img, index) => (
            <div
              key={img.id}
              className={`rounded-2xl border overflow-hidden flex flex-col bg-white transition-opacity ${
                img.active ? "border-[#E4E4E0] opacity-100" : "border-[#E4E4E0] opacity-55"
              }`}
            >
              {/* Aperçu en situation sur fond orange + cercle blanc */}
              <div className="relative h-56 w-full bg-[#FF5500] flex items-center justify-center overflow-hidden p-4">
                <div
                  aria-hidden="true"
                  className="absolute bottom-2 left-1/2 -translate-x-1/2 w-36 h-36 rounded-full bg-white"
                />
                <img
                  src={img.url}
                  alt={img.alt}
                  className="relative z-10 h-44 w-auto max-w-full object-contain"
                />
                <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-[#0D0D0D] text-[#FFF8EC] text-[10px] font-mono font-bold">
                  #{index + 1}
                </span>
                <button
                  type="button"
                  onClick={() => handleToggleActive(img.id)}
                  className={`absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors ${
                    img.active
                      ? "bg-[#0D0D0D] text-[#FFF8EC]"
                      : "bg-white text-zinc-700"
                  }`}
                >
                  {img.active ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                  <span>{img.active ? "Active" : "Masquée"}</span>
                </button>
              </div>

              {/* Métadonnées & actions */}
              <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <p className="text-[11px] font-mono text-zinc-500 truncate" title={img.url}>
                    {img.url}
                  </p>
                  <input
                    type="text"
                    value={img.alt}
                    onChange={(e) => handleUpdateAlt(img.id, e.target.value)}
                    aria-label="Texte alternatif de l'image"
                    className="w-full h-9 px-2.5 rounded-lg bg-[#FAF9F6] border border-[#E4E4E0] focus:bg-white focus:border-[#0D0D0D] text-xs text-[#0D0D0D] outline-none"
                  />
                </div>

                <div className="flex items-center justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => handleRemove(img.id)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Retirer</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
