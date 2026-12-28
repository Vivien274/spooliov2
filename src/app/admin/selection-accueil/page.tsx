"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, ExternalLink, Loader2, CheckCircle2, AlertCircle, ArrowUp, ArrowDown, Save, Monitor, Smartphone } from "lucide-react";
import { HOME_PRODUCT_COUNT } from "@/components/HomeCouleursBlocks";

interface SelectionProduct {
  id: number;
  name: string;
  slug: string;
  price: string;
  stock: number;
  image: string;
  showOnHome: boolean;
  homeOrder: number | null;
}

export default function AdminHomeSelectionPage() {
  const [products, setProducts] = useState<SelectionProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [onlySelected, setOnlySelected] = useState(false);
  const [savingIds, setSavingIds] = useState<Record<number, boolean>>({});
  const [desktopCount, setDesktopCount] = useState<number>(HOME_PRODUCT_COUNT);
  const [mobileCount, setMobileCount] = useState<number>(HOME_PRODUCT_COUNT);
  const [savingConfig, setSavingConfig] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const showToast = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/home-selection");
        if (!res.ok) throw new Error("Impossible de charger les produits");
        const data = await res.json();
        if (!cancelled) {
          setProducts(data.products || []);
          if (data.config) {
            if (typeof data.config.desktopCount === "number") setDesktopCount(data.config.desktopCount);
            if (typeof data.config.mobileCount === "number") setMobileCount(data.config.mobileCount);
          }
        }
      } catch (e: unknown) {
        if (!cancelled) {
          showToast("err", e instanceof Error ? e.message : "Erreur de chargement");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedOrdered = useMemo(
    () =>
      products
        .filter((p) => p.showOnHome)
        .sort((a, b) => {
          const oa = typeof a.homeOrder === "number" ? a.homeOrder : Number.MAX_SAFE_INTEGER;
          const ob = typeof b.homeOrder === "number" ? b.homeOrder : Number.MAX_SAFE_INTEGER;
          if (oa !== ob) return oa - ob;
          return a.id - b.id;
        }),
    [products]
  );

  const selectedCount = selectedOrdered.length;

  const maxVisibleCount = Math.max(desktopCount, mobileCount);

  // Position réelle sur la home (index 0..maxVisibleCount-1 -> #1..#N)
  const homeRankMap = useMemo(() => {
    const map = new Map<number, number>();
    selectedOrdered.slice(0, maxVisibleCount).forEach((p, i) => {
      map.set(p.id, i + 1);
    });
    return map;
  }, [selectedOrdered, maxVisibleCount]);

  const handleSaveConfig = async () => {
    setSavingConfig(true);
    try {
      const res = await fetch("/api/admin/home-selection", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ desktopCount, mobileCount }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erreur lors de l'enregistrement");
      }
      if (data.config) {
        setDesktopCount(data.config.desktopCount);
        setMobileCount(data.config.mobileCount);
      }
      showToast("ok", `Affichage mis à jour (${data.config.desktopCount} desktop · ${data.config.mobileCount} mobile)`);
    } catch (e: unknown) {
      showToast("err", e instanceof Error ? e.message : "Échec de la mise à jour");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleMove = async (productId: number, direction: -1 | 1) => {
    const idx = selectedOrdered.findIndex((p) => p.id === productId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= selectedOrdered.length) return;

    const current = selectedOrdered[idx];
    const target = selectedOrdered[targetIdx];

    // Réassigner des ordres consécutifs propres (évite les ex-aequo comme double ordre 3)
    const reordered = [...selectedOrdered];
    reordered[idx] = target;
    reordered[targetIdx] = current;

    await Promise.all(
      reordered.map((p, i) => {
        const nextOrder = i + 1;
        if (p.homeOrder !== nextOrder) {
          return updateProduct(p.id, { homeOrder: nextOrder });
        }
        return Promise.resolve();
      })
    );
  };

  const nextAvailableOrder = () => {
    const used = products
      .filter((p) => p.showOnHome && typeof p.homeOrder === "number")
      .map((p) => p.homeOrder as number);
    return used.length > 0 ? Math.max(...used) + 1 : 1;
  };

  const updateProduct = async (
    productId: number,
    patch: { showOnHome?: boolean; homeOrder?: number | null }
  ) => {
    setSavingIds((prev) => ({ ...prev, [productId]: true }));
    const previous = products;
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, ...patch } : p))
    );

    try {
      const res = await fetch("/api/admin/home-selection", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, ...patch }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erreur de sauvegarde");
      }
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId
            ? { ...p, showOnHome: data.showOnHome, homeOrder: data.homeOrder }
            : p
        )
      );
      showToast("ok", "Sélection d'accueil mise à jour");
    } catch (e: unknown) {
      setProducts(previous);
      showToast("err", e instanceof Error ? e.message : "Échec de la mise à jour");
    } finally {
      setSavingIds((prev) => ({ ...prev, [productId]: false }));
    }
  };

  const handleToggle = (product: SelectionProduct) => {
    const nextShow = !product.showOnHome;
    const nextOrder =
      nextShow && product.homeOrder === null ? nextAvailableOrder() : product.homeOrder;
    updateProduct(product.id, { showOnHome: nextShow, homeOrder: nextOrder });
  };

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => {
        if (onlySelected && !p.showOnHome) return false;
        if (!q) return true;
        return p.name.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        // Toujours afficher les produits sélectionnés en premier dans l'ordre réel de la home
        if (a.showOnHome !== b.showOnHome) {
          return a.showOnHome ? -1 : 1;
        }
        if (a.showOnHome && b.showOnHome) {
          const oa = typeof a.homeOrder === "number" ? a.homeOrder : Number.MAX_SAFE_INTEGER;
          const ob = typeof b.homeOrder === "number" ? b.homeOrder : Number.MAX_SAFE_INTEGER;
          if (oa !== ob) return oa - ob;
          return a.id - b.id;
        }
        return a.name.localeCompare(b.name, "fr");
      });
  }, [products, query, onlySelected]);

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6 font-be-vietnam">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E4E4E0]">
        <div>
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF5500]">
            SITE &amp; CONTENU
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#0D0D0D] tracking-tight mt-0.5">
            Sélection Accueil
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 mt-1">
            Active les produits à afficher dans « La sélection » sur la page d&apos;accueil et choisis le nombre affiché sur desktop et sur mobile.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`px-3.5 py-1.5 rounded-xl font-mono text-xs font-bold border ${
              selectedCount > maxVisibleCount
                ? "bg-amber-50 border-amber-300 text-amber-800"
                : selectedCount > 0
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-zinc-100 border-[#E4E4E0] text-zinc-600"
            }`}
          >
            {selectedCount} cochés · {desktopCount} desktop / {mobileCount} mobile
          </span>
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-[#E4E4E0] hover:border-[#0D0D0D] text-xs font-semibold text-[#0D0D0D] transition-colors"
          >
            <span>Voir l&apos;accueil</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-semibold ${
            toast.type === "ok"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-700"
          }`}
        >
          {toast.type === "ok" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Nombre de produits affichés : Desktop / Mobile */}
      <div className="bg-white border border-[#E4E4E0] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-xs font-bold text-[#0D0D0D]">
            <Monitor className="w-4 h-4 text-[#FF5500]" />
            <span>Desktop</span>
            <select
              value={desktopCount}
              onChange={(e) => setDesktopCount(Number(e.target.value))}
              className="h-9 px-2.5 rounded-lg bg-[#FAF9F6] border border-[#E4E4E0] focus:border-[#0D0D0D] font-mono text-xs font-bold text-[#0D0D0D] outline-none cursor-pointer"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n} produit{n > 1 ? "s" : ""}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs font-bold text-[#0D0D0D]">
            <Smartphone className="w-4 h-4 text-[#FF5500]" />
            <span>Mobile</span>
            <select
              value={mobileCount}
              onChange={(e) => setMobileCount(Number(e.target.value))}
              className="h-9 px-2.5 rounded-lg bg-[#FAF9F6] border border-[#E4E4E0] focus:border-[#0D0D0D] font-mono text-xs font-bold text-[#0D0D0D] outline-none cursor-pointer"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n} produit{n > 1 ? "s" : ""}
                </option>
              ))}
            </select>
          </label>
        </div>

        <button
          type="button"
          onClick={handleSaveConfig}
          disabled={savingConfig || loading}
          className="h-9 px-4 rounded-lg bg-[#0D0D0D] hover:bg-[#FF5500] disabled:opacity-50 text-white text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors shrink-0"
        >
          {savingConfig ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          <span>Enregistrer</span>
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un produit par nom ou slug…"
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-[#E4E4E0] focus:border-[#0D0D0D] text-sm text-[#0D0D0D] placeholder:text-zinc-400 focus:outline-none transition-colors"
          />
        </div>

        <button
          type="button"
          onClick={() => setOnlySelected((prev) => !prev)}
          className={`h-11 px-4 rounded-xl text-xs font-bold border transition-colors cursor-pointer shrink-0 ${
            onlySelected
              ? "bg-[#0D0D0D] border-[#0D0D0D] text-white no-invert"
              : "bg-white border-[#E4E4E0] text-[#0D0D0D] hover:border-[#0D0D0D]"
          }`}
        >
          {onlySelected ? "Affichés uniquement ✓" : `Voir uniquement la sélection (${selectedCount})`}
        </button>
      </div>

      {/* Products List */}
      <div className="bg-white border border-[#E4E4E0] rounded-xl overflow-hidden">
        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-sm text-zinc-500">
            <Loader2 className="w-4 h-4 animate-spin text-[#FF5500]" />
            <span>Chargement des produits…</span>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-14 text-center text-sm text-zinc-500">
            Aucun produit trouvé.
          </div>
        ) : (
          <div className="divide-y divide-[#E4E4E0]">
            {filteredProducts.map((product) => {
              const isSaving = Boolean(savingIds[product.id]);
              const homeRank = homeRankMap.get(product.id);
              const selectedIdx = product.showOnHome
                ? selectedOrdered.findIndex((p) => p.id === product.id)
                : -1;
              return (
                <div
                  key={product.id}
                  className={`px-4 py-3 flex items-center justify-between gap-4 transition-colors ${
                    homeRank
                      ? "bg-[#FFF8F4]"
                      : product.showOnHome
                      ? "bg-amber-50/50"
                      : "bg-white hover:bg-[#FAF9F6]"
                  }`}
                >
                  {/* Thumbnail + Name */}
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      decoding="async"
                      className="w-12 h-12 rounded-lg object-cover bg-[#FAF9F6] border border-[#E4E4E0] shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-[#0D0D0D] truncate">
                          {product.name}
                        </span>
                        {homeRank ? (
                          <span className="px-2 py-0.5 rounded bg-[#0D0D0D] text-[#FFF8EC] font-mono text-[10px] font-bold uppercase shrink-0">
                            {homeRank <= desktopCount && homeRank <= mobileCount
                              ? `Affiché #${homeRank}`
                              : homeRank <= desktopCount
                              ? `Desktop #${homeRank}`
                              : `Mobile #${homeRank}`}
                          </span>
                        ) : product.showOnHome ? (
                          <span className="px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-amber-800 font-mono text-[10px] font-bold uppercase shrink-0">
                            Hors sélection
                          </span>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-zinc-500 mt-0.5">
                        <span className="font-semibold text-[#0D0D0D]">{product.price}€</span>
                        <span>·</span>
                        <span className="font-mono text-[11px] truncate">/{product.slug}</span>
                      </div>
                    </div>
                  </div>

                  {/* Order buttons + input + Toggle */}
                  <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    {product.showOnHome && (
                      <>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMove(product.id, -1)}
                            disabled={isSaving || selectedIdx <= 0}
                            aria-label={`Monter ${product.name}`}
                            className="w-8 h-8 rounded-lg border border-[#E4E4E0] bg-white hover:border-[#0D0D0D] disabled:opacity-30 flex items-center justify-center text-[#0D0D0D] cursor-pointer disabled:cursor-not-allowed transition-colors"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMove(product.id, 1)}
                            disabled={isSaving || selectedIdx < 0 || selectedIdx >= selectedOrdered.length - 1}
                            aria-label={`Descendre ${product.name}`}
                            className="w-8 h-8 rounded-lg border border-[#E4E4E0] bg-white hover:border-[#0D0D0D] disabled:opacity-30 flex items-center justify-center text-[#0D0D0D] cursor-pointer disabled:cursor-not-allowed transition-colors"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <label
                            htmlFor={`order-${product.id}`}
                            className="text-[11px] font-mono uppercase text-zinc-500 hidden sm:inline"
                          >
                            Ordre
                          </label>
                          <input
                            id={`order-${product.id}`}
                            type="number"
                            min={1}
                            step={1}
                            defaultValue={product.homeOrder ?? ""}
                            key={`${product.id}-${product.homeOrder}`}
                            onBlur={(e) => {
                              const val = e.target.value.trim();
                              const nextOrder = val === "" ? null : parseInt(val, 10);
                              if (nextOrder !== product.homeOrder) {
                                updateProduct(product.id, { homeOrder: nextOrder });
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                (e.currentTarget as HTMLInputElement).blur();
                              }
                            }}
                            placeholder="1"
                            className="w-14 h-9 px-2 rounded-lg bg-white border border-[#E4E4E0] focus:border-[#FF5500] text-center font-mono text-xs font-bold text-[#0D0D0D] focus:outline-none"
                          />
                        </div>
                      </>
                    )}

                    <button
                      type="button"
                      role="switch"
                      aria-checked={product.showOnHome}
                      aria-label={`Afficher ${product.name} sur l'accueil`}
                      disabled={isSaving}
                      onClick={() => handleToggle(product)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none disabled:opacity-50 ${
                        product.showOnHome ? "bg-[#FF5500]" : "bg-zinc-300"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ${
                          product.showOnHome ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
