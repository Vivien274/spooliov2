"use client";

import { useState, useEffect } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Link from "next/link";
import confetti from "canvas-confetti";
import { ArrowRight, Lock } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { NbInput, NbButton } from "@/components/ui/nb";

interface LoyaltyCard {
  id: string;
  customerName: string | null;
  customerEmail: string | null;
  points: number;
  maxPoints: number;
  createdAt: string;
  history?: any[];
}

export default function FideliteClient() {
  const { addToCart } = useCart();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [card, setCard] = useState<LoyaltyCard | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const rewards = [
    {
      tier: 20,
      text: "Porte-clés Clavier Mécanique",
      description: "Un véritable switch mécanique monté sur un mini-support 3D. Le fidget le plus cliquable de ta journée.",
      value: 5,
    },
    {
      tier: 40,
      text: "Boîte Canette Cachette Secrète",
      description: "Une canette imprimée en 3D avec un pas de vis invisible pour ranger tes secrets.",
      value: 8,
    },
    {
      tier: 60,
      text: "Capsule Mystère",
      description: "Un objet exclusif tout juste sorti des imprimantes de l'atelier Spoolio.",
      value: 10,
    },
    {
      tier: 100,
      text: "Super Lot Mystère",
      description: "Le coffret collector pour les passionnés avec créations rares et surprises.",
      value: 15,
    },
  ];

  const handleClaimReward = (r: (typeof rewards)[0]) => {
    if (!card) return;
    addToCart(
      {
        productId: -9900 - r.tier,
        name: `[Cadeau Club Spoolio] ${r.text}`,
        slug: "cadeau-fidelite",
        price: "0.00",
        image:
          "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=300&auto=format&fit=crop&q=80",
        selectedOptions: {
          Palier: `${r.tier} points`,
          "Carte Spoolio": card.id.substring(0, 14),
        },
        isLoyaltyReward: true,
        rewardPointsCost: r.tier,
        loyaltyCardId: card.id,
      },
      1,
      true
    );
    confetti({ particleCount: 70, spread: 80, origin: { y: 0.5 } });
  };

  useEffect(() => {
    const savedEmail = localStorage.getItem("spoolio_customer_loyalty_email");
    if (savedEmail) {
      setQuery(savedEmail);
      handleSearch(savedEmail);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = async (searchTerm?: string) => {
    const q = (searchTerm ?? query).trim();
    if (!q) {
      setErrorMsg("Indique ton e-mail ou ton numéro de carte.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setCard(null);

    try {
      const res = await fetch(`/api/loyalty?id=${encodeURIComponent(q)}`);
      const data = await res.json();

      if (res.ok && data.success && data.card) {
        setCard(data.card);
        localStorage.setItem(
          "spoolio_customer_loyalty_email",
          data.card.customerEmail || q
        );
        if (data.card.points >= 20) {
          confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
        }
      } else {
        setErrorMsg(
          "Aucune carte de fidélité n'est encore associée à cette adresse e-mail ou cet identifiant."
        );
      }
    } catch {
      setErrorMsg("Erreur lors de la recherche. Réessaie dans un instant.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] flex flex-col font-be-vietnam selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      <Header variant="home-light" />

      <section className="w-full bg-[#FFD23F] border-b-2 border-[#0D0D0D] pt-24 sm:pt-28 pb-8 sm:pb-10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black uppercase tracking-[-0.03em] text-[#0D0D0D] leading-[0.95]">
            Club Spoolio · Fidélité
          </h1>
          <p className="mt-3 text-sm sm:text-base font-bold text-[#0D0D0D] max-w-xl">
            Entre ton adresse e-mail ou ton numéro de carte pour voir tes points et débloquer tes récompenses.
          </p>
        </div>
      </section>

      <main className="flex-1 pt-10 pb-20 px-5 sm:px-8 lg:px-12 max-w-[1440px] mx-auto w-full space-y-14">
        {/* Formulaire de recherche */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSearch();
          }}
          noValidate
          className="max-w-xl flex flex-col sm:flex-row items-start gap-3"
        >
          <div className="flex-1 w-full">
            <NbInput
              id="loyalty-search"
              type="text"
              label="Ton e-mail ou identifiant carte"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder="camille@exemple.fr ou spoolio-abc123"
              error={errorMsg}
            />
          </div>
          <div className="sm:pt-[22px] w-full sm:w-auto">
            <NbButton
              type="submit"
              variant="black"
              size="md"
              disabled={loading}
              className="w-full sm:w-auto"
            >
              {loading ? "Recherche..." : "Vérifier"}
            </NbButton>
          </div>
        </form>

        {/* Carte trouvée */}
        {card && (
          <div className="no-invert p-6 sm:p-8 bg-[#0D0D0D] border-2 border-[#0D0D0D] text-[#FFF8EC] space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b-2 border-[#FFF8EC]/25">
              <div>
                <span className="text-xs font-black uppercase tracking-[0.08em] text-[#FF5500]">
                  Carte Spoolio Club · N° {card.id.substring(0, 14)}
                </span>
                <h2 className="text-2xl sm:text-3xl font-black uppercase text-[#FFF8EC]" style={{ color: "#FFF8EC" }}>
                  {card.customerName || card.customerEmail || "Membre Spoolio"}
                </h2>
                {card.customerEmail && (
                  <p className="text-xs text-[#FFF8EC]/75">{card.customerEmail}</p>
                )}
              </div>

              <div className="bg-[#FFD23F] text-[#0D0D0D] border-2 border-[#FFF8EC] px-5 py-3">
                <div className="text-3xl font-black leading-none text-[#0D0D0D]">
                  {card.points} pts
                </div>
                <span className="text-[10px] uppercase tracking-wider font-black text-[#0D0D0D]">
                  Solde actuel
                </span>
              </div>
            </div>

            {(() => {
              const nextReward =
                rewards.find((r) => r.tier > card.points) ||
                rewards[rewards.length - 1];
              const prevTier =
                [...rewards].reverse().find((r) => r.tier <= card.points)?.tier || 0;
              const progressPct = Math.min(
                100,
                Math.max(
                  0,
                  ((card.points - prevTier) / Math.max(1, nextReward.tier - prevTier)) *
                    100
                )
              );

              return (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-black uppercase">
                    <span>Prochain palier : {nextReward.text}</span>
                    <span className="text-[#FFD23F]">
                      {card.points} / {nextReward.tier} pts
                    </span>
                  </div>
                  <div className="w-full h-3 bg-[#FFF8EC]/20 border border-[#FFF8EC]/40">
                    <div
                      className="h-full bg-[#FF5500]"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              );
            })()}

            <div className="flex justify-end">
              <Link
                href={`/loyalty/${card.id}`}
                target="_blank"
                className="inline-flex items-center gap-2 text-xs font-black uppercase underline underline-offset-4 text-[#FFF8EC] hover:text-[#FFD23F]"
                style={{ color: "#FFF8EC" }}
              >
                <span>Ouvrir ma carte numérique (QR Code)</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}

        {/* Explication du programme */}
        <section className="space-y-6">
          <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-[-0.02em] text-[#0D0D0D]">
            Comment gagner des points ?
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                num: "01",
                title: "Sur la boutique et les stands",
                desc: "Chaque tranche de 2 € dépensés (en ligne ou sur nos marchés) te rapporte 1 point.",
              },
              {
                num: "02",
                title: "Donne ton avis",
                desc: "Laisse un avis sur nos objets ou notre fiche Google pour recevoir des points bonus.",
              },
              {
                num: "03",
                title: "Débloque tes cadeaux",
                desc: "Dès 20, 40, 60 ou 100 points, réclame ton cadeau à l'atelier ou lors de ta prochaine commande.",
              },
            ].map((step) => (
              <div
                key={step.num}
                className="p-6 bg-white border-2 border-[#0D0D0D] space-y-2"
              >
                <span className="text-xs font-black text-[#FF5500]">{step.num}</span>
                <h3 className="text-base font-black uppercase text-[#0D0D0D]">
                  {step.title}
                </h3>
                <p className="text-xs sm:text-sm font-medium text-[#0D0D0D]/80 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Paliers */}
        <section className="space-y-6">
          <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-[-0.02em] text-[#0D0D0D]">
            Les paliers de récompenses
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {rewards.map((r) => {
              const isUnlocked = card ? card.points >= r.tier : false;
              const pointsNeeded = card ? Math.max(0, r.tier - card.points) : r.tier;

              return (
                <div
                  key={r.tier}
                  className="p-6 bg-white border-2 border-[#0D0D0D] flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-xs font-black uppercase px-2.5 py-0.5 border-2 border-[#0D0D0D] ${
                          isUnlocked ? "bg-[#7CC6FF]" : "bg-[#FFD23F]"
                        } text-[#0D0D0D]`}
                      >
                        Palier {r.tier} points
                      </span>
                      <span className="text-xs font-black uppercase px-2.5 py-0.5 bg-[#FFF8EC] border-2 border-[#0D0D0D] text-[#0D0D0D]">
                        Valeur : {r.value} €
                      </span>
                    </div>

                    <h3 className="text-lg font-black uppercase text-[#0D0D0D]">
                      {r.text}
                    </h3>
                    <p className="text-xs sm:text-sm font-medium text-[#0D0D0D]/80 leading-relaxed">
                      {r.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t-2 border-[#0D0D0D]">
                    {isUnlocked ? (
                      <NbButton
                        type="button"
                        variant="black"
                        size="md"
                        fullWidth
                        onClick={() => handleClaimReward(r)}
                      >
                        Ajouter au panier
                      </NbButton>
                    ) : (
                      <div className="flex items-center justify-between text-xs font-black uppercase text-[#0D0D0D]">
                        <span>Requis : {r.tier} pts</span>
                        <span className="inline-flex items-center gap-1.5 text-[#0D0D0D]/75">
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          Encore {pointsNeeded} pts
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
