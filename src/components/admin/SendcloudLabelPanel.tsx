"use client";

import React, { useState, useEffect } from "react";
import { Printer, Truck, Loader2, CheckCircle2, AlertCircle, ExternalLink, RefreshCw } from "lucide-react";

interface SendcloudMethod {
  id: number;
  name: string;
  carrier: string;
  minWeight: number;
  maxWeight: number;
  price: number | null;
  countryIso: string;
}

interface SendcloudServicePoint {
  id: number;
  code: string;
  name: string;
  street: string;
  houseNumber: string;
  postalCode: string;
  city: string;
  country: string;
}

interface StoredLabelInfo {
  parcelId: number;
  trackingNumber: string;
  trackingUrl?: string;
  labelUrlA4: string;
  labelUrlA6: string;
  createdAt: string;
}

interface SendcloudLabelPanelProps {
  orderId: string;
  shippingMethod: string;
  existingTrackingNumber?: string | null;
  onLabelCreated: (info: {
    trackingNumber: string;
    markAsShipped: boolean;
  }) => void;
}

const WEIGHT_PRESETS = [0.25, 0.5, 1, 2];
const STORAGE_KEY = "spoolio_sendcloud_labels_v1";

function loadStoredLabel(orderId: string): StoredLabelInfo | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw);
    return map[orderId] || null;
  } catch {
    return null;
  }
}

function saveStoredLabel(orderId: string, info: StoredLabelInfo) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[orderId] = info;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {}
}

export default function SendcloudLabelPanel({
  orderId,
  shippingMethod,
  onLabelCreated,
}: SendcloudLabelPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [weightKg, setWeightKg] = useState<number>(0.25);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [methods, setMethods] = useState<SendcloudMethod[]>([]);
  const [selectedMethodId, setSelectedMethodId] = useState<number | null>(null);
  const [servicePoint, setServicePoint] = useState<SendcloudServicePoint | null>(null);
  const [recipientSummary, setRecipientSummary] = useState<string>("");
  const [markAsShipped, setMarkAsShipped] = useState<boolean>(true);
  const [createdLabel, setCreatedLabel] = useState<StoredLabelInfo | null>(null);

  useEffect(() => {
    setExpanded(false);
    setError(null);
    setMethods([]);
    setSelectedMethodId(null);
    setServicePoint(null);
    setCreatedLabel(loadStoredLabel(orderId));
  }, [orderId]);

  const fetchOptions = async (targetWeight: number) => {
    setLoadingOptions(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/sendcloud/options?orderId=${encodeURIComponent(orderId)}&weightKg=${targetWeight}`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Impossible de charger les tarifs Sendcloud.");
      }
      if (data.configured === false) {
        throw new Error(data.error || "Sendcloud non configuré.");
      }
      setMethods(data.methods || []);
      setSelectedMethodId(data.recommendedMethodId || data.methods?.[0]?.id || null);
      setServicePoint(data.servicePoint || null);
      if (data.recipient) {
        setRecipientSummary(
          `${data.recipient.name} — ${data.recipient.postalCode} ${data.recipient.city} (${data.recipient.country})`
        );
      }
    } catch (e: any) {
      setError(e.message || "Erreur de connexion à Sendcloud.");
    } finally {
      setLoadingOptions(false);
    }
  };

  const handleOpenPanel = () => {
    setExpanded(true);
    fetchOptions(weightKg);
  };

  const handleWeightChange = (w: number) => {
    setWeightKg(w);
    fetchOptions(w);
  };

  const handleCreateLabel = async () => {
    if (!selectedMethodId) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/sendcloud/create-label", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          shippingMethodId: selectedMethodId,
          weightKg,
          servicePointId: shippingMethod === "relay" ? servicePoint?.id || null : null,
          markAsShipped,
          sendEmail: markAsShipped,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Erreur lors de la création de l'étiquette Sendcloud.");
      }

      const labelInfo: StoredLabelInfo = {
        parcelId: data.parcelId,
        trackingNumber: data.trackingNumber,
        trackingUrl: data.trackingUrl,
        labelUrlA4: data.labelUrlA4,
        labelUrlA6: data.labelUrlA6,
        createdAt: new Date().toISOString(),
      };
      setCreatedLabel(labelInfo);
      saveStoredLabel(orderId, labelInfo);
      onLabelCreated({
        trackingNumber: data.trackingNumber,
        markAsShipped,
      });
    } catch (e: any) {
      setError(e.message || "Erreur lors de la création de l'étiquette.");
    } finally {
      setCreating(false);
    }
  };

  const selectedMethod = methods.find((m) => m.id === selectedMethodId) || null;

  return (
    <div className="pt-3 mt-3 border-t border-gray-200 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] uppercase font-extrabold tracking-wider text-gray-700 flex items-center gap-1.5">
          <Truck className="w-3.5 h-3.5 text-[#ff4f00]" />
          <span>Étiquette Sendcloud</span>
        </span>
        {createdLabel && !expanded && (
          <button
            type="button"
            onClick={handleOpenPanel}
            className="text-[10px] font-bold text-gray-500 hover:text-gray-900 underline cursor-pointer"
          >
            Créer une nouvelle étiquette
          </button>
        )}
      </div>

      {/* Already generated label quick print actions */}
      {createdLabel && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Étiquette prête !</span>
            </span>
            {createdLabel.trackingNumber && (
              <span className="font-mono text-[11px] font-bold text-emerald-900 bg-white border border-emerald-200 px-2 py-0.5 rounded">
                {createdLabel.trackingNumber}
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <a
              href={createdLabel.labelUrlA4}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#ff4f00] hover:bg-[#e64600] text-white text-xs font-extrabold transition-colors shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>PDF A4</span>
            </a>
            <a
              href={createdLabel.labelUrlA6}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-gray-50 text-gray-900 border border-gray-300 text-xs font-extrabold transition-colors shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Thermique 10×15</span>
            </a>
          </div>
          {createdLabel.trackingUrl && (
            <a
              href={createdLabel.trackingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 hover:underline"
            >
              <span>Lien de suivi Sendcloud</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      )}

      {/* Trigger button if not expanded and no label yet */}
      {!expanded && !createdLabel && (
        <button
          type="button"
          onClick={handleOpenPanel}
          className="w-full py-2.5 px-3.5 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5 text-[#ff4f00]" />
          <span>Préparer l&apos;étiquette Sendcloud</span>
        </button>
      )}

      {/* Expanded Sendcloud Configurator */}
      {expanded && (
        <div className="rounded-xl bg-white border border-gray-200 p-3 space-y-3 shadow-2xs">
          {/* Weight presets */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
                Poids estimé du colis
              </span>
              <button
                type="button"
                onClick={() => fetchOptions(weightKg)}
                disabled={loadingOptions}
                className="text-[10px] font-bold text-gray-500 hover:text-gray-900 inline-flex items-center gap-1 cursor-pointer"
                title="Actualiser les tarifs"
              >
                <RefreshCw className={`w-3 h-3 ${loadingOptions ? "animate-spin" : ""}`} />
                <span>Actualiser</span>
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {WEIGHT_PRESETS.map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => handleWeightChange(w)}
                  className={`py-1.5 rounded-lg text-[11px] font-extrabold border transition-all cursor-pointer ${
                    weightKg === w
                      ? "bg-[#ff4f00] text-white border-[#ff4f00]"
                      : "bg-gray-50 text-gray-700 border-gray-200 hover:border-gray-400"
                  }`}
                >
                  {w < 1 ? `${w * 1000} g` : `${w} kg`}
                </button>
              ))}
            </div>
          </div>

          {loadingOptions ? (
            <div className="flex items-center justify-center gap-2 py-4 text-xs text-gray-500 font-semibold">
              <Loader2 className="w-4 h-4 animate-spin text-[#ff4f00]" />
              <span>Chargement des tarifs Sendcloud…</span>
            </div>
          ) : (
            <>
              {/* Recipient summary */}
              {recipientSummary && (
                <div className="text-[11px] text-gray-600 bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1.5">
                  <span className="font-bold text-gray-800">Destinataire :</span> {recipientSummary}
                </div>
              )}

              {/* Matched Service Point for Mondial Relay */}
              {shippingMethod === "relay" && (
                servicePoint ? (
                  <div className="text-[11px] bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg px-2.5 py-2 space-y-0.5">
                    <div className="font-extrabold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Relais Sendcloud trouvé (#{servicePoint.id})</span>
                    </div>
                    <div className="text-emerald-800 font-medium">
                      {servicePoint.name} — {servicePoint.postalCode} {servicePoint.city}
                    </div>
                  </div>
                ) : (
                  <div className="text-[11px] bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-2.5 py-2 font-semibold">
                    ⚠️ Point Relais non trouvé automatiquement sur Sendcloud pour ce code postal.
                  </div>
                )
              )}

              {/* Shipping method selector */}
              {methods.length > 0 ? (
                <div className="space-y-1">
                  <label className="text-[10px] font-extrabold uppercase tracking-wider text-gray-500 block">
                    Transporteur & tarif Sendcloud
                  </label>
                  <select
                    value={selectedMethodId || ""}
                    onChange={(e) => setSelectedMethodId(Number(e.target.value))}
                    className="w-full h-9 px-2.5 rounded-lg bg-white border border-gray-300 text-xs font-bold text-gray-900 focus:outline-none focus:border-[#ff4f00] cursor-pointer"
                  >
                    {methods.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} {m.price !== null ? `— ${m.price.toFixed(2).replace(".", ",")} €` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              ) : !error ? (
                <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                  Aucune méthode Sendcloud trouvée pour ce poids/pays. Essayez un autre poids.
                </div>
              ) : null}

              {/* Mark as shipped checkbox */}
              <label className="flex items-center gap-2 text-[11px] text-gray-700 font-semibold cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={markAsShipped}
                  onChange={(e) => setMarkAsShipped(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-gray-300 text-[#ff4f00] focus:ring-[#ff4f00]"
                />
                <span>Passer en &laquo; Expédiée &raquo; &amp; envoyer le suivi au client</span>
              </label>

              {error && (
                <div className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5 flex items-start gap-1.5 font-semibold">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Generate button */}
              <button
                type="button"
                onClick={handleCreateLabel}
                disabled={creating || !selectedMethodId || (shippingMethod === "relay" && !servicePoint)}
                className="w-full py-2.5 px-3.5 rounded-xl bg-[#ff4f00] hover:bg-[#e64600] disabled:bg-gray-300 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer disabled:cursor-not-allowed"
              >
                {creating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Création de l&apos;étiquette…</span>
                  </>
                ) : (
                  <>
                    <Printer className="w-3.5 h-3.5" />
                    <span>
                      Générer l&apos;étiquette
                      {selectedMethod?.price !== null && selectedMethod?.price !== undefined
                        ? ` (${selectedMethod.price.toFixed(2).replace(".", ",")} €)`
                        : ""}
                    </span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
