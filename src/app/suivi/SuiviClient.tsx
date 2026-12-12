"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getItemProductUrl, parseItemName } from "@/lib/orderUtils";
import OrderItemOptionsViewer from "@/components/OrderItemOptionsViewer";

interface OrderDetail {
  id: string;
  status: string;
  shippingMethod: string;
  relayDetails: {
    id: string;
    name: string;
    address: string;
  } | null;
  items: {
    name: string;
    quantity: number;
    price: string;
    slug?: string;
  }[];
  total: number;
  shippingCost: number;
  createdAt: string;
}

const MACHINES = ["Berthe", "Philomène", "Ursule", "Godelaine", "Claudine"];

function SuiviContent() {
  const searchParams = useSearchParams();
  const initialId = searchParams.get("id") || "";
  const initialEmail = searchParams.get("email") || "";

  const [orderId, setOrderId] = useState<string>(initialId);
  const [email, setEmail] = useState<string>(initialEmail);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<OrderDetail | null>(null);

  const getMachineForOrder = (id: string) => {
    let sum = 0;
    for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
    return MACHINES[sum % MACHINES.length];
  };

  const machineName = order ? getMachineForOrder(order.id) : "";

  const fetchOrder = useCallback(async (targetId: string, targetEmail: string) => {
    if (!targetId.trim() || !targetEmail.trim()) {
      setError("Veuillez remplir tous les champs.");
      return;
    }

    setLoading(true);
    setError(null);
    setOrder(null);

    try {
      let cleanId = targetId.trim();
      if (cleanId.toLowerCase().startsWith("sim_")) {
        cleanId = cleanId.slice(4);
      }

      const res = await fetch(
        `/api/suivi?id=${encodeURIComponent(cleanId)}&email=${encodeURIComponent(targetEmail.trim())}`
      );
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Commande introuvable.");
      }

      setOrder(data.order);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erreur de connexion.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialId || !initialEmail) return;
    let cancelled = false;
    (async () => {
      try {
        let cleanId = initialId.trim();
        if (cleanId.toLowerCase().startsWith("sim_")) {
          cleanId = cleanId.slice(4);
        }
        const res = await fetch(
          `/api/suivi?id=${encodeURIComponent(cleanId)}&email=${encodeURIComponent(initialEmail.trim())}`
        );
        const data = await res.json();
        if (!cancelled) {
          if (!res.ok) {
            setError(data.error || "Commande introuvable.");
          } else {
            setOrder(data.order);
          }
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Erreur de connexion.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initialId, initialEmail]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetchOrder(orderId, email);
  };

  const getStatusStep = (status: string) => {
    switch (status) {
      case "attente_impression":
        return 1;
      case "impression":
        return 2;
      case "emballe":
        return 3;
      case "expedie":
        return 4;
      case "livre":
        return 5;
      default:
        return 1;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "attente_impression":
        return "En attente de fabrication";
      case "impression":
        return "Impression 3D en cours 🤖";
      case "emballe":
        return "Emballé à l'atelier 📦";
      case "expedie":
        return "Expédié / Prêt au retrait 🚚";
      case "livre":
        return "Livré ✅";
      default:
        return "Statut inconnu";
    }
  };

  const activeStep = order ? getStatusStep(order.status) : 1;

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-zinc-900 font-sans flex flex-col justify-between selection:bg-[#FF5500] selection:text-white">
      {/* Sticky Header */}
      <Header />

      {/* Main Content */}
      <main className="flex-1 max-w-[800px] w-full mx-auto px-6 pt-28 lg:pt-32 pb-16 flex flex-col justify-center">
        <h1 className="text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-center text-zinc-950 font-antonio mb-8 mt-6 sm:mt-10">
          Suivre ma commande
        </h1>

        {!order ? (
          /* SEARCH FORM */
          <div className="max-w-[450px] w-full mx-auto bg-white border border-[#E4E4E0] rounded-3xl p-6 md:p-8 shadow-sm">
            <p className="text-xs text-zinc-600 font-sans leading-relaxed mb-6 text-center">
              Saisissez le numéro de votre commande (ex: SP-12345) et votre adresse email de facturation pour suivre son impression en temps réel.
            </p>

            <form onSubmit={handleSearch} className="flex flex-col gap-4 font-sans">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                  Numéro de commande
                </label>
                <input
                  type="text"
                  required
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  placeholder="SP-XXXXX"
                  className="h-11 bg-zinc-50 border border-zinc-200 rounded-xl px-4 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#FF5500] focus:bg-white transition-colors"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-zinc-500">
                  Adresse e-mail
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nom@exemple.com"
                  className="h-11 bg-zinc-50 border border-zinc-200 rounded-xl px-4 text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-[#FF5500] focus:bg-white transition-colors"
                />
              </div>

              {error && (
                <div className="text-[10px] text-red-600 bg-red-50 border border-red-200 px-3 py-2.5 rounded-lg font-sans">
                  ⚠️ {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 flex items-center justify-center bg-zinc-900 hover:bg-zinc-800 disabled:bg-zinc-400 text-white text-xs font-bold rounded-xl transition-all shadow-md mt-2 cursor-pointer disabled:cursor-not-allowed no-invert keep-white"
              >
                {loading ? (
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  "Rechercher ma commande"
                )}
              </button>
            </form>
          </div>
        ) : (
          /* ORDER DETAILS & TIMELINE */
          <div className="flex flex-col gap-6 font-sans">
            {/* Header info card */}
            <div className="bg-white border border-[#E4E4E0] rounded-3xl p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest block mb-0.5">Commande</span>
                <h2 className="text-xl font-black text-zinc-950">{order.id}</h2>
                <span className="text-xs text-zinc-500 font-sans block mt-1">
                  Reçue le {new Date(order.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
              <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 shrink-0">
                <span className="text-[10px] font-black text-zinc-500 uppercase tracking-widest block mb-0.5">État actuel</span>
                <span className="text-sm font-black text-emerald-700 tracking-wide uppercase">
                  {getStatusText(order.status)}
                </span>
              </div>
            </div>

            {/* Visual Progress Timeline */}
            <div className="bg-white border border-[#E4E4E0] rounded-3xl p-6 md:p-8 shadow-xs flex flex-col gap-8">
              <h3 className="text-sm sm:text-base font-black text-zinc-950 uppercase tracking-wider">Avancement de la fabrication</h3>

              <div className="relative flex flex-col sm:flex-row justify-between gap-8 sm:gap-4 select-none">
                {/* Connecting Line background */}
                <div className="absolute left-[15px] sm:left-0 sm:top-[18px] right-0 bottom-0 sm:bottom-auto w-[2px] sm:w-full h-full sm:h-[2px] bg-zinc-200 z-0" />
                {/* Active progress bar overlay */}
                <div
                  className="absolute left-[15px] sm:left-0 sm:top-[18px] w-[2px] sm:h-[2px] bg-emerald-500 z-0 transition-all duration-500"
                  style={{
                    height: typeof window !== "undefined" && window.innerWidth < 640 ? `${((activeStep - 1) / 4) * 100}%` : "2px",
                    width: typeof window !== "undefined" && window.innerWidth >= 640 ? `${((activeStep - 1) / 4) * 100}%` : "2px",
                  }}
                />

                {[
                  { step: 1, label: "Payé", desc: "Paiement validé" },
                  { step: 2, label: "Imprimé", desc: "Berthe & Ursule impriment" },
                  { step: 3, label: "Emballé", desc: "Colis prêt avec amour" },
                  { step: 4, label: "Expédié", desc: order.shippingMethod === "pickup" ? "Prêt au retrait" : "Remis au transporteur" },
                  { step: 5, label: "Livré", desc: order.shippingMethod === "pickup" ? "Retiré à l'atelier" : "Colis réceptionné" },
                ].map((s) => {
                  const isDone = activeStep >= s.step;
                  const isCurrent = activeStep === s.step;
                  return (
                    <div key={s.step} className="flex sm:flex-col items-start sm:items-center text-left sm:text-center gap-4 sm:gap-2 z-10 flex-1 relative">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-sm border transition-all ${
                        isDone
                          ? "bg-emerald-500 border-emerald-500 text-white shadow-md shadow-emerald-500/20 no-invert keep-white"
                          : "bg-zinc-100 border-zinc-200 text-zinc-400"
                      } ${isCurrent ? "ring-4 ring-emerald-500/20 animate-pulse scale-105" : ""}`}>
                        {isDone && s.step < activeStep ? "✓" : s.step}
                      </div>
                      <div>
                        <span className={`text-sm font-extrabold block ${isDone ? "text-zinc-950" : "text-zinc-400"}`}>
                          {s.label}
                        </span>
                        <span className="text-xs text-zinc-500 font-sans block mt-0.5 leading-snug max-w-[140px]">
                          {s.desc}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Interactive 3D Printer Animation (Visible only when status is 'impression') */}
              {order.status === "impression" && (
                <div className="flex flex-col items-center justify-center p-6 bg-orange-50/70 rounded-2xl border border-[#FF5500]/25 my-4 gap-4 animate-reveal select-none">
                  <div className="relative w-48 h-36 border border-zinc-800 rounded-xl overflow-hidden bg-zinc-950 flex flex-col justify-end p-2 z-0 no-invert shadow-inner">
                    <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none" />
                    <div className="absolute top-2 left-4 right-4 h-0.5 bg-white/20" />
                    <div className="absolute top-2 left-6 bottom-2 w-0.5 bg-white/10" />
                    <div className="absolute top-2 right-6 bottom-2 w-0.5 bg-white/10" />
                    <div className="absolute top-2 left-12 bottom-2 w-0.5 bg-white/5 border-l border-dashed border-white/25" />
                    <div className="w-full h-2 bg-[#FF5500]/20 border-t border-[#FF5500]/40 rounded-sm relative z-0 flex items-center justify-center shadow-lg shadow-[#FF5500]/10">
                      <span className="w-8 h-0.5 bg-[#FF5500]/80 blur-[2px] animate-pulse" />
                    </div>
                    <div className="absolute left-8 right-8 top-1/2 -translate-y-1/2 h-1 bg-white/20 flex items-center justify-center animate-printer-gantry z-10">
                      <div className="w-6 h-6 bg-gray-800 border border-white/20 rounded-md relative flex flex-col items-center justify-start pt-1 animate-printer-nozzle shadow-md">
                        <div className="w-2.5 h-2.5 bg-yellow-500 rounded-full animate-ping opacity-75" />
                        <div className="absolute bottom-[-3px] w-1.5 h-1.5 bg-yellow-600 rounded-full" />
                      </div>
                    </div>
                    <div className="absolute top-2 left-1/2 -translate-x-1/2 w-[1px] bg-[#FF5500]/50 bottom-1/2 z-0" />
                    <span className="absolute top-4 right-8 text-[8px] font-black text-white/10 uppercase tracking-widest pointer-events-none">Spoolio</span>
                  </div>
                  <div className="text-center font-sans">
                    <p className="text-sm text-zinc-950 font-extrabold flex items-center gap-1.5 justify-center">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF5500] opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FF5500]"></span>
                      </span>
                      <span>🤖 {machineName} s&apos;active sur votre commande !</span>
                    </p>
                    <p className="text-xs text-zinc-600 mt-1 leading-normal">Fabrication active par dépôt de filament PLA biosourcé à 215°C.</p>
                  </div>
                </div>
              )}

              {/* Statut Explanatory Text Box */}
              <div className="p-4 sm:p-5 rounded-2xl bg-zinc-50 border border-[#E4E4E0] text-sm text-zinc-700 font-sans leading-relaxed mt-2 select-none">
                {order.status === "attente_impression" && (
                  <p>Votre commande a été reçue et validée. Elle est placée dans la file d&apos;attente d&apos;impression. Dès qu&apos;une buse se libère, la fabrication commencera.</p>
                )}
                {order.status === "impression" && (
                  <p>🛠️ <strong className="text-zinc-950">L&apos;atelier s&apos;active !</strong> Nos imprimantes 3D de précision (Berthe, Philomène, Ursule, Godelaine ou Claudine) façonnent actuellement vos objets couche par couche. Température de buse moyenne : 215°C.</p>
                )}
                {order.status === "emballe" && (
                  <p>📦 <strong className="text-zinc-950">Fini d&apos;imprimer !</strong> Votre commande a passé le contrôle qualité. Nous l&apos;emballons soigneusement dans un carton éco-conçu avec une surprise exclusive imprimée en 3D à l&apos;intérieur.</p>
                )}
                {order.status === "expedie" && (
                  <p>🚚 {order.shippingMethod === "pickup"
                    ? <span>✨ <strong className="text-zinc-950">Disponible !</strong> Votre commande est prête. Vous pouvez venir la récupérer directement à notre atelier de Comines dès aujourd&apos;hui.</span>
                    : <span>✨ <strong className="text-zinc-950">Expédié !</strong> Votre colis a été remis au transporteur ({order.shippingMethod === "relay" ? "Mondial Relay" : order.shippingMethod === "denmark" ? "International Danemark" : "Colissimo Domicile"}). Vous recevrez un e-mail de suivi contenant les informations de transport incessamment.</span>
                  }</p>
                )}
                {order.status === "livre" && (
                  <p>✅ <strong className="text-zinc-950">Livré !</strong> Votre commande a bien été {order.shippingMethod === "pickup" ? "retirée à l'atelier" : "livrée"}. Merci pour votre confiance et amusez-vous bien avec vos créations Spoolio !</p>
                )}
              </div>
            </div>

            {/* Items Recap Grid */}
            <div className="bg-white border border-[#E4E4E0] rounded-3xl p-6 shadow-xs">
              <h3 className="text-xs font-black text-zinc-950 uppercase tracking-wider mb-4">Récapitulatif des objets</h3>
              <div className="flex flex-col gap-3 font-sans">
                {order.items
                  .filter((item) => !String(item.name || "").toLowerCase().trim().startsWith("frais de livraison"))
                  .map((item, idx) => {
                  const itemUrl = getItemProductUrl(item);
                  const { mainName, options } = parseItemName(item.name);
                  return (
                    <div key={idx} className="flex flex-col py-2.5 border-b border-zinc-100 last:border-0 last:pb-0 gap-1 font-sans">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          {itemUrl ? (
                            <Link
                              href={itemUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-bold text-zinc-900 hover:text-[#FF5500] transition-colors inline-flex items-center gap-1.5 group"
                              title="Ouvrir la fiche produit sur le site"
                            >
                              <span>{mainName}</span>
                              <span className="text-[10px] text-zinc-400 group-hover:text-[#FF5500] transition-colors">↗</span>
                            </Link>
                          ) : (
                            <span className="font-bold text-zinc-900">{mainName}</span>
                          )}
                          <span className="text-[10px] text-zinc-500 font-sans">x{item.quantity}</span>
                        </div>
                        <span className="font-extrabold text-zinc-800">{(parseFloat(item.price) * item.quantity).toFixed(2)}€</span>
                      </div>
                      {options.length > 0 && (
                        <OrderItemOptionsViewer options={options} isLight={true} />
                      )}
                    </div>
                  );
                })}

                <div className="flex items-center justify-between text-xs text-zinc-500 border-t border-zinc-200 pt-4 mt-2">
                  <span>Frais d&apos;envoi ({order.shippingMethod === "pickup" ? "Retrait" : order.shippingMethod === "denmark" ? "Danemark" : (order.shippingMethod === "relay" ? "Relais" : "Domicile")})</span>
                  <span>{order.shippingCost === 0 ? "Offert" : `${order.shippingCost.toFixed(2)}€`}</span>
                </div>
                <div className="flex items-center justify-between text-sm font-bold text-zinc-950 mt-1">
                  <span>Total payé</span>
                  <span className="text-base font-black text-zinc-950">{order.total.toFixed(2)}€</span>
                </div>
              </div>

              {order.relayDetails && (
                <div className="mt-4 pt-4 border-t border-zinc-200 text-xs font-sans">
                  <span className="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5">Point Relais sélectionné</span>
                  <div className="flex items-start gap-2">
                    <span className="text-sm mt-0.5">🏪</span>
                    <div>
                      <span className="font-bold text-emerald-700 block">{order.relayDetails.name}</span>
                      <span className="text-[10px] text-zinc-500 block">{order.relayDetails.address}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => setOrder(null)}
              className="mt-4 text-xs font-bold text-zinc-500 hover:text-zinc-950 transition-colors text-center self-center cursor-pointer"
            >
              &larr; Rechercher une autre commande
            </button>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function SuiviClient() {
  return (
    <Suspense fallback={null}>
      <SuiviContent />
    </Suspense>
  );
}
