"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getItemProductUrl, parseItemName } from "@/lib/orderUtils";
import OrderItemOptionsViewer from "@/components/OrderItemOptionsViewer";
import { NbInput, NbButton, NbAlert } from "@/components/ui/nb";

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
  const [fieldErrors, setFieldErrors] = useState<{ orderId?: string; email?: string }>({});
  const [order, setOrder] = useState<OrderDetail | null>(null);

  const getMachineForOrder = (id: string) => {
    let sum = 0;
    for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
    return MACHINES[sum % MACHINES.length];
  };

  const machineName = order ? getMachineForOrder(order.id) : "";

  const fetchOrder = useCallback(async (targetId: string, targetEmail: string) => {
    const nextErr: { orderId?: string; email?: string } = {};
    if (!targetId.trim()) nextErr.orderId = "Indique ton numéro de commande.";
    if (!targetEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail.trim())) {
      nextErr.email = "Indique une adresse e-mail valide.";
    }
    setFieldErrors(nextErr);
    if (Object.keys(nextErr).length > 0) return;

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
        return "Impression 3D en cours";
      case "emballe":
        return "Emballé à l'atelier";
      case "expedie":
        return "Expédié / Prêt au retrait";
      case "livre":
        return "Livré";
      default:
        return "Statut inconnu";
    }
  };

  const activeStep = order ? getStatusStep(order.status) : 1;

  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col justify-between selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      <Header variant="home-light" />

      <section className="w-full bg-[#7CC6FF] border-b-2 border-[#0D0D0D] pt-24 sm:pt-28 pb-8 sm:pb-10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black uppercase tracking-[-0.03em] text-[#0D0D0D] leading-[0.95]">
            Suivre ma commande
          </h1>
          <p className="mt-3 text-sm sm:text-base font-bold text-[#0D0D0D] max-w-xl">
            Entre ton numéro de commande et ton adresse e-mail pour suivre sa fabrication en direct.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-[900px] w-full mx-auto px-5 sm:px-8 pt-10 pb-20">
        {!order ? (
          <form onSubmit={handleSearch} noValidate className="max-w-lg flex flex-col gap-5">
            <NbInput
              id="suivi-order-id"
              type="text"
              required
              label="Numéro de commande"
              value={orderId}
              onChange={(e) => {
                setOrderId(e.target.value);
                if (fieldErrors.orderId) setFieldErrors((p) => ({ ...p, orderId: undefined }));
              }}
              placeholder="SP-XXXXX"
              error={fieldErrors.orderId}
            />

            <NbInput
              id="suivi-email"
              type="email"
              required
              label="Ton e-mail"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
              placeholder="ton@email.fr"
              error={fieldErrors.email}
            />

            {error && <NbAlert variant="error">{error}</NbAlert>}

            <div>
              <NbButton
                type="submit"
                variant="black"
                size="lg"
                disabled={loading}
                className="w-full sm:w-auto sm:min-w-[240px]"
              >
                {loading ? "Recherche..." : "Suivre ma commande"}
              </NbButton>
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="bg-white border-2 border-[#0D0D0D] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-black text-[#0D0D0D]/70 uppercase tracking-[0.08em] block mb-0.5">
                  Commande
                </span>
                <h2 className="text-2xl font-black text-[#0D0D0D]">{order.id}</h2>
                <span className="text-xs font-semibold text-[#0D0D0D]/75 block mt-1">
                  Reçue le{" "}
                  {new Date(order.createdAt).toLocaleDateString("fr-FR", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <div className="px-4 py-2 bg-[#FFD23F] border-2 border-[#0D0D0D] shrink-0">
                <span className="text-[10px] font-black text-[#0D0D0D]/75 uppercase tracking-widest block">
                  État actuel
                </span>
                <span className="text-sm font-black text-[#0D0D0D] uppercase">
                  {getStatusText(order.status)}
                </span>
              </div>
            </div>

            <div className="bg-white border-2 border-[#0D0D0D] p-6 md:p-8 flex flex-col gap-6">
              <h3 className="text-sm sm:text-base font-black text-[#0D0D0D] uppercase tracking-[0.06em]">
                Avancement de la fabrication
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                {[
                  { step: 1, label: "Payé", desc: "Paiement validé" },
                  { step: 2, label: "Imprimé", desc: `${machineName} imprime` },
                  { step: 3, label: "Emballé", desc: "Colis préparé" },
                  {
                    step: 4,
                    label: "Expédié",
                    desc: order.shippingMethod === "pickup" ? "Prêt au retrait" : "Remis au transporteur",
                  },
                  {
                    step: 5,
                    label: "Livré",
                    desc: order.shippingMethod === "pickup" ? "Retiré à l'atelier" : "Colis réceptionné",
                  },
                ].map((s) => {
                  const isDone = activeStep >= s.step;
                  return (
                    <div
                      key={s.step}
                      className={`p-3 border-2 border-[#0D0D0D] ${
                        isDone ? "bg-[#FFD23F] text-[#0D0D0D]" : "bg-[#FFF8EC] text-[#0D0D0D]/55"
                      }`}
                    >
                      <span className="text-xs font-black uppercase block">
                        0{s.step} · {s.label}
                      </span>
                      <span className="text-xs font-semibold block mt-1">{s.desc}</span>
                    </div>
                  );
                })}
              </div>

              <div className="p-4 bg-[#FFF8EC] border-2 border-[#0D0D0D] text-sm font-semibold text-[#0D0D0D] leading-relaxed">
                {order.status === "attente_impression" && (
                  <p>Ta commande est validée et placée dans la file d&apos;impression de l&apos;atelier.</p>
                )}
                {order.status === "impression" && (
                  <p>{machineName} façonne actuellement tes objets couche par couche à Comines.</p>
                )}
                {order.status === "emballe" && (
                  <p>Ta commande a passé le contrôle qualité et est en cours d&apos;emballage à l&apos;atelier.</p>
                )}
                {order.status === "expedie" && (
                  <p>
                    {order.shippingMethod === "pickup"
                      ? "Ta commande est prête : tu peux venir la récupérer à l'atelier de Comines."
                      : `Ton colis a été remis au transporteur (${order.shippingMethod === "relay" ? "Mondial Relay" : "Colissimo Domicile"}).`}
                  </p>
                )}
                {order.status === "livre" && (
                  <p>Ta commande a bien été livrée. Merci pour ta confiance !</p>
                )}
              </div>
            </div>

            <div className="bg-white border-2 border-[#0D0D0D] p-6">
              <h3 className="text-xs font-black text-[#0D0D0D] uppercase tracking-[0.06em] mb-4">
                Récapitulatif des objets
              </h3>
              <div className="flex flex-col gap-3">
                {order.items
                  .filter(
                    (item) =>
                      !String(item.name || "")
                        .toLowerCase()
                        .trim()
                        .startsWith("frais de livraison")
                  )
                  .map((item, idx) => {
                    const itemUrl = getItemProductUrl(item);
                    const { mainName, options } = parseItemName(item.name);
                    return (
                      <div
                        key={idx}
                        className="flex flex-col py-2.5 border-b border-[#0D0D0D]/20 last:border-0 gap-1"
                      >
                        <div className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            {itemUrl ? (
                              <Link
                                href={itemUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-black text-[#0D0D0D] hover:text-[#FF5500]"
                              >
                                {mainName} ↗
                              </Link>
                            ) : (
                              <span className="font-black text-[#0D0D0D]">{mainName}</span>
                            )}
                            <span className="text-xs font-bold text-[#0D0D0D]/70">
                              ×{item.quantity}
                            </span>
                          </div>
                          <span className="font-black text-[#0D0D0D]">
                            {(parseFloat(item.price) * item.quantity)
                              .toFixed(2)
                              .replace(".", ",")}{" "}
                            €
                          </span>
                        </div>
                        {options.length > 0 && (
                          <OrderItemOptionsViewer options={options} isLight={true} />
                        )}
                      </div>
                    );
                  })}

                <div className="flex items-center justify-between text-xs font-bold text-[#0D0D0D]/80 border-t-2 border-[#0D0D0D] pt-4 mt-2">
                  <span>
                    Frais d&apos;envoi (
                    {order.shippingMethod === "pickup"
                      ? "Retrait"
                      : order.shippingMethod === "relay"
                        ? "Point Relais"
                        : "Domicile"}
                    )
                  </span>
                  <span>
                    {order.shippingCost === 0
                      ? "Offert"
                      : `${order.shippingCost.toFixed(2).replace(".", ",")} €`}
                  </span>
                </div>
                <div className="flex items-center justify-between text-base font-black text-[#0D0D0D]">
                  <span>Total payé</span>
                  <span>{order.total.toFixed(2).replace(".", ",")} €</span>
                </div>
              </div>

              {order.relayDetails && (
                <div className="mt-4 pt-4 border-t-2 border-[#0D0D0D] text-xs">
                  <span className="block font-black uppercase tracking-[0.06em] mb-1">
                    Point Relais sélectionné
                  </span>
                  <span className="font-black block">{order.relayDetails.name}</span>
                  <span className="font-semibold text-[#0D0D0D]/80 block">
                    {order.relayDetails.address}
                  </span>
                </div>
              )}
            </div>

            <div>
              <NbButton
                type="button"
                variant="cream"
                size="sm"
                onClick={() => setOrder(null)}
              >
                ← Rechercher une autre commande
              </NbButton>
            </div>
          </div>
        )}
      </main>

      <Footer variant="home-couleurs" />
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
