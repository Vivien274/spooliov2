"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Printer, Truck, Loader2, CheckCircle2, AlertCircle, ExternalLink, RefreshCw } from "lucide-react";

const MUNBYN_BRIDGE_URL = "http://127.0.0.1:9123";

interface SendcloudMethod {
  code: string;
  name: string;
  carrier: string;
  lastMile: string;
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
    markAsPacked: boolean;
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
  existingTrackingNumber,
  onLabelCreated,
}: SendcloudLabelPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [weightKg, setWeightKg] = useState<number>(0.25);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [methods, setMethods] = useState<SendcloudMethod[]>([]);
  const [selectedOptionCode, setSelectedOptionCode] = useState<string>("");
  const [servicePoint, setServicePoint] = useState<SendcloudServicePoint | null>(null);
  const [recipientSummary, setRecipientSummary] = useState<string>("");
  const [markAsPacked, setMarkAsPacked] = useState<boolean>(true);
  const [createdLabel, setCreatedLabel] = useState<StoredLabelInfo | null>(null);
  const [lookingUpExisting, setLookingUpExisting] = useState<boolean>(false);

  // Local MUNBYN print bridge states
  const [munbynOnline, setMunbynOnline] = useState<boolean>(false);
  const [autoPrintMunbyn, setAutoPrintMunbyn] = useState<boolean>(true);
  const [printingMunbyn, setPrintingMunbyn] = useState<boolean>(false);
  const [printSuccessMsg, setPrintSuccessMsg] = useState<string | null>(null);
  const [printErrorMsg, setPrintErrorMsg] = useState<string | null>(null);

  // Ping local Mac print bridge silently
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1500);

    fetch(`${MUNBYN_BRIDGE_URL}/health`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.ok && data?.available !== false) {
          setMunbynOnline(true);
        }
      })
      .catch(() => {
        if (!cancelled) setMunbynOnline(false);
      })
      .finally(() => {
        window.clearTimeout(timer);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [orderId]);

  useEffect(() => {
    setExpanded(false);
    setError(null);
    setMethods([]);
    setSelectedOptionCode("");
    setServicePoint(null);
    setPrintSuccessMsg(null);
    setPrintErrorMsg(null);

    const cached = loadStoredLabel(orderId);
    setCreatedLabel(cached);

    // If not in localStorage yet, check Sendcloud API directly by trackingNumber / orderId
    if (!cached) {
      let cancelled = false;
      setLookingUpExisting(true);
      const qs = new URLSearchParams({ orderId });
      if (existingTrackingNumber) {
        qs.set("trackingNumber", existingTrackingNumber);
      }
      fetch(`/api/admin/sendcloud/lookup?${qs.toString()}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!cancelled && data?.found && data?.parcelId) {
            const foundInfo: StoredLabelInfo = {
              parcelId: data.parcelId,
              trackingNumber: data.trackingNumber || existingTrackingNumber || "",
              trackingUrl: data.trackingUrl || "",
              labelUrlA4: data.labelUrlA4,
              labelUrlA6: data.labelUrlA6,
              createdAt: new Date().toISOString(),
            };
            setCreatedLabel(foundInfo);
            saveStoredLabel(orderId, foundInfo);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setLookingUpExisting(false);
        });
      return () => {
        cancelled = true;
      };
    } else {
      setLookingUpExisting(false);
    }
  }, [orderId, existingTrackingNumber]);

  const sendLabelToMunbyn = useCallback(
    async (labelUrlA6: string, targetOrderId: string) => {
      setPrintingMunbyn(true);
      setPrintSuccessMsg(null);
      setPrintErrorMsg(null);
      try {
        const pdfRes = await fetch(labelUrlA6, { cache: "no-store" });
        if (!pdfRes.ok) {
          throw new Error("Impossible de récupérer le PDF 10×15 depuis Sendcloud.");
        }
        const pdfBlob = await pdfRes.arrayBuffer();

        const printRes = await fetch(
          `${MUNBYN_BRIDGE_URL}/print?job=${encodeURIComponent(`Spoolio-${targetOrderId}`)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/pdf" },
            body: pdfBlob,
          }
        );
        const printData = await printRes.json().catch(() => ({}));
        if (!printRes.ok || !printData.ok) {
          throw new Error(printData.error || "Erreur d'envoi vers la MUNBYN.");
        }

        setPrintSuccessMsg("Étiquette envoyée à la MUNBYN !");
      } catch (e: any) {
        setPrintErrorMsg(e.message || "Erreur lors de l'impression sur la MUNBYN.");
      } finally {
        setPrintingMunbyn(false);
      }
    },
    []
  );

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
      setSelectedOptionCode(data.recommendedOptionCode || data.methods?.[0]?.code || "");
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
    if (!selectedOptionCode) return;
    setCreating(true);
    setError(null);
    setPrintSuccessMsg(null);
    setPrintErrorMsg(null);
    try {
      const res = await fetch("/api/admin/sendcloud/create-label", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          shippingOptionCode: selectedOptionCode,
          weightKg,
          servicePointId: shippingMethod === "relay" ? servicePoint?.id || null : null,
          markAsPacked,
          markAsShipped: false,
          sendEmail: false,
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
      setExpanded(false);
      onLabelCreated({
        trackingNumber: data.trackingNumber,
        markAsPacked,
      });

      // Automatically print on MUNBYN if connected and enabled
      if (munbynOnline && autoPrintMunbyn && data.labelUrlA6) {
        await sendLabelToMunbyn(data.labelUrlA6, orderId);
      }
    } catch (e: any) {
      setError(e.message || "Erreur lors de la création de l'étiquette.");
    } finally {
      setCreating(false);
    }
  };

  const selectedMethod = methods.find((m) => m.code === selectedOptionCode) || null;

  return (
    <div className="pt-3 mt-3 border-t border-gray-200 space-y-2.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[10px] uppercase font-extrabold tracking-wider text-gray-700 flex items-center gap-1.5">
          <Truck className="w-3.5 h-3.5 text-[#ff4f00]" />
          <span>Étiquette Sendcloud</span>
          {munbynOnline && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[9px] font-bold text-emerald-700 normal-case tracking-normal">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
              MUNBYN prête
            </span>
          )}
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
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 space-y-2.5">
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

          {/* 1-click direct MUNBYN button when local bridge is detected */}
          {munbynOnline && (
            <button
              type="button"
              disabled={printingMunbyn}
              onClick={() => sendLabelToMunbyn(createdLabel.labelUrlA6, orderId)}
              className="w-full py-2.5 px-3.5 rounded-lg bg-[#ff4f00] hover:bg-[#e64600] disabled:opacity-60 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer"
            >
              {printingMunbyn ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Impression sur MUNBYN…</span>
                </>
              ) : (
                <>
                  <Printer className="w-3.5 h-3.5" />
                  <span>Imprimer sur MUNBYN (1 clic)</span>
                </>
              )}
            </button>
          )}

          {printSuccessMsg && (
            <div className="text-[11px] font-bold text-emerald-800 bg-white border border-emerald-200 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>{printSuccessMsg}</span>
            </div>
          )}

          {printErrorMsg && (
            <div className="text-[11px] font-bold text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{printErrorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <a
              href={createdLabel.labelUrlA4}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-extrabold transition-colors shadow-xs ${
                munbynOnline
                  ? "bg-white hover:bg-gray-50 text-gray-800 border border-gray-300"
                  : "bg-[#ff4f00] hover:bg-[#e64600] text-white"
              }`}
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
              <span>PDF 10×15</span>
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
        lookingUpExisting ? (
          <div className="w-full py-2.5 px-3.5 rounded-xl bg-gray-100 border border-gray-200 text-gray-600 text-xs font-bold flex items-center justify-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#ff4f00]" />
            <span>Vérification sur Sendcloud…</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleOpenPanel}
            className="w-full py-2.5 px-3.5 rounded-xl bg-gray-900 hover:bg-black text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-[#ff4f00]" />
            <span>Préparer l&apos;étiquette Sendcloud</span>
          </button>
        )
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
                    value={selectedOptionCode}
                    onChange={(e) => setSelectedOptionCode(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg bg-white border border-gray-300 text-xs font-bold text-gray-900 focus:outline-none focus:border-[#ff4f00] cursor-pointer"
                  >
                    {methods.map((m) => (
                      <option key={m.code} value={m.code}>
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

              {/* Options checkboxes */}
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-[11px] text-gray-700 font-semibold cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={markAsPacked}
                    onChange={(e) => setMarkAsPacked(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-gray-300 text-[#ff4f00] focus:ring-[#ff4f00]"
                  />
                  <span>Passer la commande en &laquo; Emballée &raquo; 📦</span>
                </label>

                {munbynOnline && (
                  <label className="flex items-center gap-2 text-[11px] text-emerald-800 font-bold cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={autoPrintMunbyn}
                      onChange={(e) => setAutoPrintMunbyn(e.target.checked)}
                      className="w-3.5 h-3.5 rounded border-emerald-400 text-[#ff4f00] focus:ring-[#ff4f00]"
                    />
                    <span>Imprimer automatiquement sur la MUNBYN (10×15)</span>
                  </label>
                )}
              </div>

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
                disabled={creating || !selectedOptionCode || (shippingMethod === "relay" && !servicePoint)}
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
                      {munbynOnline && autoPrintMunbyn
                        ? "Générer & Imprimer (MUNBYN)"
                        : "Générer l'étiquette"}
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
