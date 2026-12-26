"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { useCart } from "@/context/CartContext";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import EnjeuBanner from "@/components/EnjeuBanner";
import { NbAlert } from "@/components/ui/nb";
import { MANUFACTURING_LEAD_TIME_LABEL } from "@/lib/deliveryEstimate";
import { calculateLoyaltyPoints, LoyaltyEligibleItem } from "@/lib/loyaltyPoints";

function SuccessPageContent() {
  const { clearCart } = useCart();
  const searchParams = useSearchParams();
  const isSimulated = searchParams.get("simulated") === "true";
  const sessionId = searchParams.get("session_id");

  const [realOrderId, setRealOrderId] = useState<string | null>(null);
  const [loadingOrder, setLoadingOrder] = useState<boolean>(!!sessionId);
  const [loyaltyCard, setLoyaltyCard] = useState<any | null>(null);
  const [orderItems, setOrderItems] = useState<LoyaltyEligibleItem[]>([]);

  useEffect(() => {
    clearCart();
  }, []);

  useEffect(() => {
    if (!sessionId) return;

    let retries = 0;
    const maxRetries = 6;

    const fetchOrderId = async () => {
      try {
        const res = await fetch(`/api/orders/by-session?session_id=${sessionId}`);
        if (res.ok) {
          const data = await res.json();
          if (data.orderId) {
            setRealOrderId(data.orderId);
            if (data.loyaltyCard) {
              setLoyaltyCard(data.loyaltyCard);
            }
            if (Array.isArray(data.orderItems)) {
              setOrderItems(data.orderItems);
            }
            setLoadingOrder(false);
            return;
          }
        }
      } catch (err) {
        console.error("Failed to load order ID from session:", err);
      }

      if (retries < maxRetries) {
        retries++;
        setTimeout(fetchOrderId, 1200);
      } else {
        setLoadingOrder(false);
      }
    };

    fetchOrderId();
  }, [sessionId]);

  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col justify-between selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      <Header variant="home-light" />

      <main className="flex-1 max-w-[680px] w-full mx-auto px-5 sm:px-8 pt-28 sm:pt-32 pb-16 flex flex-col gap-6">
        {/* Bandeau confirmation sobre */}
        <div className="bg-white border-2 border-[#0D0D0D] p-6 sm:p-8 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#FF5500] text-[#0D0D0D] border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.06em]">
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>Paiement validé</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-[-0.025em] text-[#0D0D0D]">
            Merci pour votre commande !
          </h1>

          <p className="text-sm font-medium text-[#0D0D0D]/85 leading-relaxed">
            Votre paiement a été validé avec succès. Vos créations vont bientôt prendre vie couche par couche !
          </p>
        </div>

        {/* Message de Vivien */}
        <div className="w-full p-5 bg-white border-2 border-[#0D0D0D] flex items-center gap-4 text-left">
          <div className="relative w-16 h-16 bg-[#FFF8EC] border-2 border-[#0D0D0D] shrink-0 overflow-hidden">
            <Image
              src="/images/vivien-avatar.png"
              alt="Vivien Spoolio"
              fill
              className="object-contain p-1"
            />
          </div>
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-black uppercase text-sm text-[#0D0D0D]">
                Vivien de l&apos;Atelier
              </span>
              <span className="no-invert text-[10px] font-black uppercase tracking-[0.06em] bg-[#0D0D0D] text-[#FFF8EC] px-2 py-0.5" style={{ color: "#FFF8EC" }}>
                Créateur
              </span>
            </div>
            <p className="text-xs sm:text-sm font-medium text-[#0D0D0D]/85 leading-relaxed">
              &laquo;&nbsp;Merci infiniment pour ta confiance ! Je fais chauffer les imprimantes 3D tout de suite pour lancer ta commande.&nbsp;&raquo;
            </p>
          </div>
        </div>

        {/* Récapitulatif de commande */}
        <div className="w-full bg-white border-2 border-[#0D0D0D] divide-y-2 divide-[#0D0D0D] text-xs sm:text-sm">
          <div className="flex items-center justify-between gap-4 px-5 py-3.5">
            <span className="font-black uppercase tracking-[0.05em] text-[#0D0D0D]/70">
              Statut
            </span>
            <span className="font-black uppercase text-[#0D0D0D]">
              Paiement validé
            </span>
          </div>

          {sessionId && (
            <div className="flex items-center justify-between gap-4 px-5 py-3.5">
              <span className="font-black uppercase tracking-[0.05em] text-[#0D0D0D]/70">
                Commande ID
              </span>
              <span className="font-mono font-bold text-[#0D0D0D] select-all truncate max-w-[220px]">
                {loadingOrder ? (
                  <span className="font-sans italic text-[#0D0D0D]/65">
                    Recherche en cours...
                  </span>
                ) : realOrderId ? (
                  realOrderId
                ) : (
                  `${sessionId.slice(0, 18)}...`
                )}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-4 px-5 py-3.5">
            <span className="font-black uppercase tracking-[0.05em] text-[#0D0D0D]/70">
              Délai de fabrication
            </span>
            <span className="font-bold text-[#0D0D0D] text-right">
              {MANUFACTURING_LEAD_TIME_LABEL} (Comines, France)
            </span>
          </div>
        </div>

        {/* Enjeu Companion App */}
        <EnjeuBanner variant="compact" className="w-full text-left" />

        {/* Carte de fidélité si connectée */}
        {loyaltyCard &&
          (() => {
            const currentRewards: Record<number, string> = {
              20: "Porte-clés Clavier Mécanique",
              40: "Boîte Canette Cachette Secrète",
              60: "Capsule Mystère",
              100: "Super Lot Mystère",
            };
            if (typeof window !== "undefined") {
              try {
                const saved = localStorage.getItem("spoolio_loyalty_rewards");
                if (saved) {
                  const parsed = JSON.parse(saved);
                  Object.keys(parsed).forEach((k) => {
                    const pts = parseInt(k);
                    if (parsed[pts]?.text) {
                      currentRewards[pts] = parsed[pts].text;
                    }
                  });
                }
              } catch {}
            }

            const getNextRewardDetails = (points: number) => {
              if (points < 20)
                return { target: 20, text: currentRewards[20], diff: 20 - points };
              if (points < 40)
                return { target: 40, text: currentRewards[40], diff: 40 - points };
              if (points < 60)
                return { target: 60, text: currentRewards[60], diff: 60 - points };
              if (points < 100)
                return { target: 100, text: currentRewards[100], diff: 100 - points };
              return null;
            };

            const getPointsAdded = () => {
              if (!loyaltyCard || !realOrderId) return null;
              const latestEvent = loyaltyCard.history?.[0];
              if (latestEvent && latestEvent.reason?.includes(realOrderId)) {
                return latestEvent.points;
              }
              if (orderItems.length > 0) {
                const computed = calculateLoyaltyPoints(orderItems);
                return computed > 0 ? `+${computed}` : null;
              }
              return null;
            };

            const pointsAdded = getPointsAdded();
            const nextReward = getNextRewardDetails(loyaltyCard.points);
            const progressPercent = nextReward
              ? Math.min(100, (loyaltyCard.points / nextReward.target) * 100)
              : 100;

            return (
              <div className="w-full bg-white border-2 border-[#0D0D0D] p-5 sm:p-6 space-y-4 text-left">
                <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-[#0D0D0D]">
                  <div>
                    <h2 className="text-sm font-black text-[#0D0D0D] uppercase tracking-[0.04em]">
                      Carte Super-Fan Connectée
                    </h2>
                    <p className="text-[11px] font-mono font-bold text-[#0D0D0D]/70 uppercase">
                      Badge ID : {loyaltyCard.id}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 bg-[#FFF8EC] border-2 border-[#0D0D0D] font-black text-xs tabular-nums">
                    {loyaltyCard.points} PTS
                  </span>
                </div>

                <p className="text-xs sm:text-sm font-medium text-[#0D0D0D] leading-relaxed">
                  Merci{" "}
                  <strong className="font-black">
                    {loyaltyCard.customerName || "l'ami"}
                  </strong>{" "}
                  !
                  {pointsAdded && (
                    <>
                      {" "}
                      Ton achat vient de créditer{" "}
                      <strong className="font-black text-[#FF5500]">
                        {pointsAdded} points
                      </strong>{" "}
                      sur ta carte.
                    </>
                  )}{" "}
                  Solde actuel :{" "}
                  <strong className="font-black">{loyaltyCard.points} pts</strong>.
                </p>

                {nextReward && (
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-[11px] font-black uppercase text-[#0D0D0D]">
                      <span>Progrès vers palier {nextReward.target} pts</span>
                      <span className="tabular-nums">
                        {loyaltyCard.points} / {nextReward.target} pts
                      </span>
                    </div>
                    <div className="w-full h-3 bg-[#FFF8EC] border-2 border-[#0D0D0D] overflow-hidden">
                      <div
                        className="h-full bg-[#FF5500]"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                    <p className="text-xs font-medium text-[#0D0D0D]/85">
                      Plus que <strong className="font-black">{nextReward.diff} points</strong> avant de débloquer :{" "}
                      <strong className="font-black text-[#FF5500]">{nextReward.text}</strong>.
                    </p>
                  </div>
                )}

                <Link
                  href={`/loyalty/${loyaltyCard.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-[0.04em] text-[#0D0D0D] hover:text-[#FF5500] underline underline-offset-4"
                >
                  <span>Consulter ma carte fidélité</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            );
          })()}

        {isSimulated && (
          <NbAlert variant="warning">
            Mode simulation activé. Aucune transaction réelle n&apos;a été effectuée.
          </NbAlert>
        )}

        {/* Boutons d'action */}
        <div className="flex flex-col sm:flex-row gap-3 w-full pt-2">
          <Link
            href="/boutique"
            className="no-invert w-full sm:flex-1 h-12 min-h-[48px] px-6 inline-flex items-center justify-center text-xs sm:text-sm font-black uppercase tracking-[0.05em] text-[#FFF8EC] bg-[#0D0D0D] hover:bg-[#FF5500] border-2 border-[#0D0D0D] transition-colors cursor-pointer"
            style={{ color: "#FFF8EC" }}
          >
            <span style={{ color: "#FFF8EC" }}>Retourner à la boutique</span>
          </Link>
          <Link
            href="/"
            className="w-full sm:flex-1 h-12 min-h-[48px] px-6 inline-flex items-center justify-center text-xs sm:text-sm font-black uppercase tracking-[0.05em] text-[#0D0D0D] bg-white hover:bg-[#FFD23F] border-2 border-[#0D0D0D] transition-colors cursor-pointer"
          >
            Page d&apos;accueil
          </Link>
        </div>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] flex items-center justify-center font-be-vietnam">
          <div className="bg-white border-2 border-[#0D0D0D] px-6 py-4 text-xs font-black uppercase tracking-[0.08em]">
            Enregistrement de la commande...
          </div>
        </div>
      }
    >
      <SuccessPageContent />
    </Suspense>
  );
}
