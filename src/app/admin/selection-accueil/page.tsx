"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, ExternalLink, Loader2, CheckCircle2, AlertCircle } from "lucide-react";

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

  const selectedCount = useMemo(
    () => products.filter((p) => p.showOnHome).length,
    [products]
  );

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
        // En mode "sélection uniquement", trier par ordre d'affichage.
        // Sinon garder un ordre alphabétique stable pour ne pas faire sauter le scroll au toggle.
        if (onlySelected) {
          const oa = typeof a.homeOrder === "number" ? a.homeOrder : 9999;
          const ob = typeof b.homeOrder === "number" ? b.homeOrder : 9999;
          if (oa !== ob) return oa - ob;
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
            Active les produits à afficher dans la section « La sélection » sur la page d&apos;accueil (maximum 8 produits, triés par ordre).
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`px-3.5 py-1.5 rounded-xl font-mono text-xs font-bold border ${
              selectedCount > 8
                ? "bg-amber-50 border-amber-300 text-amber-800"
                : selectedCount > 0
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-zinc-100 border-[#E4E4E0] text-zinc-600"
            }`}
          >
            {selectedCount} / 8 affichés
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
              return (
                <div
                  key={product.id}
                  className={`px-4 py-3 flex items-center justify-between gap-4 transition-colors ${
                    product.showOnHome ? "bg-[#FFF8F4]" : "bg-white hover:bg-[#FAF9F6]"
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
                      <div className="text-sm font-bold text-[#0D0D0D] truncate">
                        {product.name}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-zinc-500 mt-0.5">
                        <span className="font-semibold text-[#0D0D0D]">{product.price}€</span>
                        <span>·</span>
                        <span className="font-mono text-[11px] truncate">/{product.slug}</span>
                      </div>
                    </div>
                  </div>

                  {/* Order input + Toggle */}
                  <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                    {product.showOnHome && (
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
                          className="w-16 h-9 px-2 rounded-lg bg-white border border-[#E4E4E0] focus:border-[#FF5500] text-center font-mono text-xs font-bold text-[#0D0D0D] focus:outline-none"
                        />
                      </div>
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
