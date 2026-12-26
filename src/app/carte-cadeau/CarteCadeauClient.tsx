"use client";

import { useState, useRef, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {
  Gift,
  Sparkles,
  Check,
  Copy,
  Heart,
  User,
  CreditCard,
  ShieldCheck,
  Zap,
  PartyPopper,
  Gamepad2,
  Smile,
  Palette,
} from "lucide-react";
import Link from "next/link";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

const PRESET_AMOUNTS = [10, 25, 50, 100];

const CARD_THEMES = [
  {
    id: "cosmic",
    name: "Cosmic Aurora",
    bgGradient: "from-indigo-600 via-purple-700 to-pink-600",
    glow: "shadow-[0_25px_60px_rgba(168,85,247,0.45)] border-purple-400/40",
    badgeBg: "bg-purple-500/20 text-purple-200 border-purple-400/30",
    accentColor: "#a855f7",
    textColor: "text-purple-300",
    dot: "bg-purple-500",
  },
  {
    id: "lava",
    name: "Spoolio Lava",
    bgGradient: "from-[#ff4f00] via-[#c02600] to-black",
    glow: "shadow-[0_25px_60px_rgba(255,79,0,0.45)] border-[#ff4f00]/40",
    badgeBg: "bg-[#ff4f00]/20 text-[#ff4f00] border-[#ff4f00]/30",
    accentColor: "#ff4f00",
    textColor: "text-[#ff4f00]",
    dot: "bg-[#ff4f00]",
  },
  {
    id: "cyber",
    name: "Cyber Emerald",
    bgGradient: "from-emerald-600 via-teal-800 to-slate-950",
    glow: "shadow-[0_25px_60px_rgba(16,185,129,0.45)] border-emerald-400/40",
    badgeBg: "bg-emerald-500/20 text-emerald-300 border-emerald-400/30",
    accentColor: "#10b981",
    textColor: "text-emerald-300",
    dot: "bg-emerald-400",
  },
  {
    id: "candy",
    name: "Candy Pop",
    bgGradient: "from-pink-500 via-rose-500 to-cyan-500",
    glow: "shadow-[0_25px_60px_rgba(244,114,182,0.45)] border-pink-300/40",
    badgeBg: "bg-pink-500/20 text-pink-200 border-pink-300/30",
    accentColor: "#ec4899",
    textColor: "text-pink-300",
    dot: "bg-pink-400",
  },
  {
    id: "chrome",
    name: "Diamond Chrome",
    bgGradient: "from-slate-300 via-zinc-600 to-slate-900",
    glow: "shadow-[0_25px_60px_rgba(255,255,255,0.35)] border-white/40",
    badgeBg: "bg-white/20 text-white border-white/30",
    accentColor: "#ffffff",
    textColor: "text-white",
    dot: "bg-white",
  },
];

const OCCASIONS = [
  { id: "plaisir", label: "Plaisir d'offrir 🎁", icon: Gift },
  { id: "anniversaire", label: "Joyeux Anniversaire 🎂", icon: PartyPopper },
  { id: "gaming", label: "Zone Gaming 🎮", icon: Gamepad2 },
  { id: "merci", label: "Un Grand Merci 💖", icon: Heart },
];

function GiftCardContent({ initialSearchParams = {} }: { initialSearchParams?: Record<string, string | undefined> }) {
  const success = initialSearchParams.success === "true";
  const codeParam = initialSearchParams.code;
  const amountParam = initialSearchParams.amount;

  const [selectedAmount, setSelectedAmount] = useState<number>(25);
  const [customAmount, setCustomAmount] = useState<string>("");
  const [isCustom, setIsCustom] = useState<boolean>(false);

  const [selectedTheme, setSelectedTheme] = useState(CARD_THEMES[0]);
  const [selectedOccasion, setSelectedOccasion] = useState(OCCASIONS[0]);

  const [isForRecipient, setIsForRecipient] = useState<boolean>(true);
  const [buyerName, setBuyerName] = useState<string>("");
  const [buyerEmail, setBuyerEmail] = useState<string>("");
  const [recipientName, setRecipientName] = useState<string>("");
  const [recipientEmail, setRecipientEmail] = useState<string>("");
  const [customMessage, setCustomMessage] = useState<string>("");

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    amount?: string;
    buyerEmail?: string;
    recipientEmail?: string;
  }>({});
  const [copied, setCopied] = useState<boolean>(false);

  // 3D Motion Tilt Values
  const cardRef = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [15, -15]), { stiffness: 300, damping: 25 });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-15, 15]), { stiffness: 300, damping: 25 });
  const sheenX = useTransform(mouseX, [-0.5, 0.5], [0, 100]);
  const sheenY = useTransform(mouseY, [-0.5, 0.5], [0, 100]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const width = rect.width;
    const height = rect.height;
    const x = (e.clientX - rect.left) / width - 0.5;
    const y = (e.clientY - rect.top) / height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const effectiveAmount = isCustom
    ? parseFloat(customAmount) || 0
    : selectedAmount;

  const handleCopyCode = () => {
    if (codeParam) {
      navigator.clipboard.writeText(codeParam);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handlePurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const nextErr: { amount?: string; buyerEmail?: string; recipientEmail?: string } = {};
    if (effectiveAmount < 5 || effectiveAmount > 500) {
      nextErr.amount = "Le montant doit être compris entre 5 € et 500 €.";
    }
    if (!buyerEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail.trim())) {
      nextErr.buyerEmail = "Indique une adresse e-mail valide.";
    }
    if (
      isForRecipient &&
      recipientEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail.trim())
    ) {
      nextErr.recipientEmail = "L'adresse e-mail du destinataire est invalide.";
    }

    setFieldErrors(nextErr);
    if (Object.keys(nextErr).length > 0) return;

    setLoading(true);

    try {
      const res = await fetch("/api/gift-card/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: effectiveAmount,
          buyerName,
          buyerEmail,
          recipientName: isForRecipient ? recipientName : null,
          recipientEmail: isForRecipient ? recipientEmail : null,
          customMessage: isForRecipient ? customMessage : null,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Une erreur est survenue.");
      }

      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err: any) {
      setError(err.message || "Impossible d'initier l'achat de la carte cadeau.");
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col items-center selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      <Header variant="home-light" />

      {/* Un seul bandeau de couleur en haut de page */}
      <section className="w-full bg-[#FF5500] border-b-2 border-[#0D0D0D] pt-24 sm:pt-28 pb-8 sm:pb-10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <h1 className="font-be-vietnam font-black uppercase text-3xl sm:text-5xl lg:text-6xl leading-[0.95] tracking-[-0.03em] text-[#0D0D0D]">
            La carte cadeau Spoolio 3D
          </h1>
          <p className="mt-3 text-sm sm:text-base font-bold text-[#0D0D0D] max-w-2xl">
            Personnalise ta carte avec le montant et le thème de ton choix. Valable 1 an sur toutes nos créations 3D !
          </p>
        </div>
      </section>

      <main className="w-full max-w-[1440px] px-5 sm:px-8 lg:px-12 pt-10 pb-20 relative z-10 flex flex-col items-center">

        {/* ============================================================ */}
        {/* SUCCESS SCREEN STATE                                          */}
        {/* ============================================================ */}
        {success && codeParam ? (
          <div className="w-full max-w-xl bg-white border-2 border-[#0D0D0D] p-8 flex flex-col items-center text-center space-y-6">
            <div className="w-14 h-14 bg-[#FFD23F] border-2 border-[#0D0D0D] flex items-center justify-center text-[#0D0D0D]">
              <Check className="w-7 h-7" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-black uppercase tracking-[-0.02em] text-[#0D0D0D]">
                Carte cadeau activée
              </h2>
              <p className="text-sm text-[#0D0D0D]/80 font-medium">
                Un e-mail de confirmation a été envoyé. Voici ton code unique :
              </p>
            </div>

            <div className="no-invert w-full bg-[#0D0D0D] border-2 border-[#0D0D0D] p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex flex-col items-start min-w-0">
                <span className="text-[11px] font-black uppercase tracking-[0.08em] text-[#FFD23F]">
                  CODE CARTE CADEAU ({amountParam || "25"} €)
                </span>
                <strong className="text-xl sm:text-2xl font-mono font-black text-[#FFF8EC] tracking-widest truncate" style={{ color: "#FFF8EC" }}>
                  {codeParam}
                </strong>
              </div>

              <button
                type="button"
                onClick={handleCopyCode}
                className="h-11 px-4 bg-[#FFF8EC] hover:bg-[#FFD23F] text-[#0D0D0D] border-2 border-[#FFF8EC] font-black text-xs uppercase tracking-[0.06em] transition-colors flex items-center gap-2 shrink-0 cursor-pointer"
                style={{ color: "#0D0D0D" }}
              >
                {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
                <span>{copied ? "Copié" : "Copier"}</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full pt-2">
              <Link
                href="/boutique"
                className="no-invert flex-1 h-12 px-6 bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] border-2 border-[#0D0D0D] font-black text-xs uppercase tracking-[0.06em] flex items-center justify-center transition-colors"
                style={{ color: "#FFF8EC" }}
              >
                Utiliser dans la boutique
              </Link>
              <button
                type="button"
                onClick={() => (window.location.href = "/carte-cadeau")}
                className="h-12 px-6 bg-white hover:bg-[#FFD23F] text-[#0D0D0D] border-2 border-[#0D0D0D] font-black text-xs uppercase tracking-[0.06em] transition-colors cursor-pointer"
              >
                Acheter une autre carte
              </button>
            </div>
          </div>
        ) : (
          /* ============================================================ */
          /* PURCHASE FORM & 3D INTERACTIVE CARD STATE                     */
          /* ============================================================ */
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT COLUMN: INTERACTIVE 3D HOLOGRAM CARD (Col 1 to 5) */}
            <div className="lg:col-span-5 sticky top-28 space-y-6">
              {/* 3D Motion Perspective Card */}
              <div
                className="perspective-[1000px] w-full no-invert keep-white"
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
              >
                <motion.div
                  ref={cardRef}
                  style={{ rotateX, rotateY }}
                  className={`relative w-full aspect-[1.58/1] rounded-3xl overflow-hidden border bg-gradient-to-br ${selectedTheme.bgGradient} p-6 flex flex-col justify-between ${selectedTheme.glow} transition-shadow duration-500 select-none group`}
                >
                  {/* Holographic specular light sweep layer */}
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/25 to-transparent pointer-events-none"
                    style={{
                      opacity: 0.6,
                      backgroundPosition: `${sheenX.get()}% ${sheenY.get()}%`,
                    }}
                  />

                  {/* Shimmer light bar sweep */}
                  <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />

                  {/* Card Top Header */}
                  <div className="relative z-10 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-black/30 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-md">
                        <Sparkles className="w-4 h-4 text-amber-300" />
                      </div>
                      <span className="text-xs font-black uppercase tracking-widest text-white font-antonio">
                        Spoolio 3D
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-black/40 backdrop-blur-md border border-white/20 text-white">
                        {selectedOccasion.label}
                      </span>
                      <span className="px-3.5 py-1 rounded-full bg-white text-black text-xs font-black uppercase tracking-wider shadow-lg">
                        {effectiveAmount.toFixed(2)}€
                      </span>
                    </div>
                  </div>

                  {/* Card Center Message */}
                  <div className="relative z-10 space-y-1.5 my-auto">
                    <span className="text-[9px] font-mono uppercase tracking-widest text-white/80 font-bold">
                      CARTE CADEAU IMPRESSION 3D
                    </span>
                    {isForRecipient && recipientName ? (
                      <h3 className="text-xl font-black text-white leading-tight font-antonio tracking-tight drop-shadow">
                        Pour {recipientName}
                      </h3>
                    ) : (
                      <h3 className="text-xl font-black text-white leading-tight font-antonio tracking-tight drop-shadow">
                        Carte Cadeau Spoolio
                      </h3>
                    )}

                    {isForRecipient && customMessage && (
                      <p className="text-xs text-white/90 italic line-clamp-2 bg-black/40 backdrop-blur-md p-2.5 rounded-xl border border-white/15 shadow-inner">
                        « {customMessage} »
                      </p>
                    )}
                  </div>

                  {/* Card Footer Code Preview */}
                  <div className="relative z-10 pt-3 border-t border-white/20 flex items-center justify-between text-[10px] font-mono font-bold text-white/80">
                    <span className="tracking-widest">SPOOLIO-XXXX-XXXX</span>
                    <span className="text-[9px] bg-black/30 px-2 py-0.5 rounded-md border border-white/10 uppercase">
                      100% BIOSOURCÉ 🌾
                    </span>
                  </div>
                </motion.div>
              </div>

              <div className="p-4 bg-white border-2 border-[#0D0D0D] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-[#0D0D0D] uppercase tracking-[0.06em]">
                    Thème visuel de la carte
                  </span>
                  <span className="text-xs font-bold text-[#0D0D0D]/75">{selectedTheme.name}</span>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {CARD_THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => setSelectedTheme(theme)}
                      className={`flex items-center gap-2 px-3 py-2 border-2 border-[#0D0D0D] text-xs font-black uppercase transition-colors cursor-pointer shrink-0 ${
                        selectedTheme.id === theme.id
                          ? "no-invert bg-[#0D0D0D] text-[#FFF8EC]"
                          : "bg-white text-[#0D0D0D] hover:bg-[#FFD23F]"
                      }`}
                      style={selectedTheme.id === theme.id ? { color: "#FFF8EC" } : undefined}
                    >
                      <span className={`w-2.5 h-2.5 ${theme.dot}`} />
                      <span>{theme.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 bg-white border-2 border-[#0D0D0D] space-y-2 text-xs font-semibold text-[#0D0D0D]">
                <p>Valable 1 an sur l&apos;ensemble de la boutique Spoolio.</p>
                <p>Utilisable en une ou plusieurs fois jusqu&apos;à épuisement du solde.</p>
              </div>
            </div>

            {/* RIGHT COLUMN: CONFIGURATION FORM (Col 6 to 12) */}
            <form
              onSubmit={handlePurchase}
              noValidate
              className="lg:col-span-7 bg-white border-2 border-[#0D0D0D] p-6 sm:p-8 space-y-8 text-[#0D0D0D]"
            >
              {error && (
                <div
                  role="alert"
                  className="no-invert p-4 bg-[#0D0D0D] border-2 border-[#0D0D0D] text-[#FFF8EC] text-xs font-bold"
                  style={{ color: "#FFF8EC" }}
                >
                  {error}
                </div>
              )}

              {/* Step 1: Choose Amount */}
              <div className="space-y-3">
                <label className="text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D] block">
                  1. Choisis le montant
                </label>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {PRESET_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setSelectedAmount(amt);
                        setIsCustom(false);
                        setFieldErrors((p) => ({ ...p, amount: undefined }));
                      }}
                      className={`h-12 text-sm font-black transition-colors border-2 border-[#0D0D0D] cursor-pointer ${
                        !isCustom && selectedAmount === amt
                          ? "no-invert bg-[#0D0D0D] text-[#FFF8EC]"
                          : "bg-white text-[#0D0D0D] hover:bg-[#FFD23F]"
                      }`}
                      style={!isCustom && selectedAmount === amt ? { color: "#FFF8EC" } : undefined}
                    >
                      {amt} €
                    </button>
                  ))}
                </div>

                {/* Custom Amount Option */}
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setIsCustom(true)}
                    className={`text-xs font-black uppercase tracking-[0.04em] underline underline-offset-4 cursor-pointer ${
                      isCustom ? "text-[#FF5500]" : "text-[#0D0D0D]"
                    }`}
                  >
                    Ou saisir un montant libre (entre 5 € et 500 €)
                  </button>

                  {isCustom && (
                    <div className="mt-2 relative max-w-xs">
                      <input
                        type="number"
                        min="5"
                        max="500"
                        placeholder="Montant libre (ex : 35)"
                        value={customAmount}
                        onChange={(e) => {
                          setCustomAmount(e.target.value);
                          setFieldErrors((p) => ({ ...p, amount: undefined }));
                        }}
                        aria-invalid={fieldErrors.amount ? true : undefined}
                        className="nb-field w-full h-12 min-h-[48px] px-4 pr-9 bg-white border-2 border-[#0D0D0D] text-[#0D0D0D] font-bold text-base"
                      />
                      <span className="absolute right-3.5 top-3 text-base font-black text-[#0D0D0D]">
                        €
                      </span>
                    </div>
                  )}
                  {fieldErrors.amount && (
                    <p
                      role="alert"
                      className="mt-2 text-xs font-black text-[#0D0D0D] bg-[#FFD23F] border-2 border-[#0D0D0D] px-2.5 py-1.5 w-fit"
                    >
                      {fieldErrors.amount}
                    </p>
                  )}
                </div>
              </div>

              {/* Step 2: Occasion Picker */}
              <div className="space-y-3">
                <label className="text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D] block">
                  2. Occasion &amp; thème
                </label>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {OCCASIONS.map((occ) => {
                    const isSelected = selectedOccasion.id === occ.id;
                    return (
                      <button
                        key={occ.id}
                        type="button"
                        onClick={() => setSelectedOccasion(occ)}
                        className={`p-3 border-2 border-[#0D0D0D] text-left transition-colors cursor-pointer ${
                          isSelected
                            ? "no-invert bg-[#0D0D0D] text-[#FFF8EC]"
                            : "bg-white text-[#0D0D0D] hover:bg-[#FFD23F]"
                        }`}
                        style={isSelected ? { color: "#FFF8EC" } : undefined}
                      >
                        <span className="text-xs font-black uppercase leading-tight block">
                          {occ.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 3: Recipient Type */}
              <div className="space-y-3">
                <label className="text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D] block">
                  3. Pour qui est cette carte ?
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setIsForRecipient(true)}
                    className={`h-12 text-xs font-black uppercase tracking-[0.04em] transition-colors border-2 border-[#0D0D0D] flex items-center justify-center cursor-pointer ${
                      isForRecipient
                        ? "no-invert bg-[#0D0D0D] text-[#FFF8EC]"
                        : "bg-white text-[#0D0D0D] hover:bg-[#FFD23F]"
                    }`}
                    style={isForRecipient ? { color: "#FFF8EC" } : undefined}
                  >
                    Offrir à un proche
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsForRecipient(false)}
                    className={`h-12 text-xs font-black uppercase tracking-[0.04em] transition-colors border-2 border-[#0D0D0D] flex items-center justify-center cursor-pointer ${
                      !isForRecipient
                        ? "no-invert bg-[#0D0D0D] text-[#FFF8EC]"
                        : "bg-white text-[#0D0D0D] hover:bg-[#FFD23F]"
                    }`}
                    style={!isForRecipient ? { color: "#FFF8EC" } : undefined}
                  >
                    Pour moi-même
                  </button>
                </div>
              </div>

              {/* Step 4: Details & Personalization */}
              <div className="space-y-4 pt-4 border-t-2 border-[#0D0D0D]">
                <label className="text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D] block">
                  4. Tes informations
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="gc-buyer-name"
                      className="text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D]"
                    >
                      Ton nom
                    </label>
                    <input
                      id="gc-buyer-name"
                      type="text"
                      placeholder="Camille Dupont"
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      className="nb-field w-full h-12 min-h-[48px] px-3.5 bg-white border-2 border-[#0D0D0D] text-[#0D0D0D] text-base font-semibold"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="gc-buyer-email"
                      className="text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D]"
                    >
                      Ton e-mail *
                    </label>
                    <input
                      id="gc-buyer-email"
                      type="email"
                      required
                      placeholder="camille@exemple.fr"
                      value={buyerEmail}
                      onChange={(e) => {
                        setBuyerEmail(e.target.value);
                        if (fieldErrors.buyerEmail) {
                          setFieldErrors((p) => ({ ...p, buyerEmail: undefined }));
                        }
                      }}
                      aria-invalid={fieldErrors.buyerEmail ? true : undefined}
                      className="nb-field w-full h-12 min-h-[48px] px-3.5 bg-white border-2 border-[#0D0D0D] text-[#0D0D0D] text-base font-semibold"
                    />
                    {fieldErrors.buyerEmail && (
                      <span
                        role="alert"
                        className="text-xs font-black text-[#0D0D0D] bg-[#FFD23F] border-2 border-[#0D0D0D] px-2.5 py-1"
                      >
                        {fieldErrors.buyerEmail}
                      </span>
                    )}
                  </div>
                </div>

                {isForRecipient && (
                  <div className="space-y-4 pt-4 border-t-2 border-[#0D0D0D]">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="gc-recipient-name"
                          className="text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D]"
                        >
                          Nom du destinataire
                        </label>
                        <input
                          id="gc-recipient-name"
                          type="text"
                          placeholder="Alex"
                          value={recipientName}
                          onChange={(e) => setRecipientName(e.target.value)}
                          className="nb-field w-full h-12 min-h-[48px] px-3.5 bg-white border-2 border-[#0D0D0D] text-[#0D0D0D] text-base font-semibold"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="gc-recipient-email"
                          className="text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D]"
                        >
                          E-mail du destinataire (optionnel)
                        </label>
                        <input
                          id="gc-recipient-email"
                          type="email"
                          placeholder="alex@exemple.fr"
                          value={recipientEmail}
                          onChange={(e) => {
                            setRecipientEmail(e.target.value);
                            if (fieldErrors.recipientEmail) {
                              setFieldErrors((p) => ({ ...p, recipientEmail: undefined }));
                            }
                          }}
                          aria-invalid={fieldErrors.recipientEmail ? true : undefined}
                          className="nb-field w-full h-12 min-h-[48px] px-3.5 bg-white border-2 border-[#0D0D0D] text-[#0D0D0D] text-base font-semibold"
                        />
                        {fieldErrors.recipientEmail && (
                          <span
                            role="alert"
                            className="text-xs font-black text-[#0D0D0D] bg-[#FFD23F] border-2 border-[#0D0D0D] px-2.5 py-1"
                          >
                            {fieldErrors.recipientEmail}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="gc-custom-message"
                        className="text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D]"
                      >
                        Ton message
                      </label>
                      <textarea
                        id="gc-custom-message"
                        rows={3}
                        placeholder="Dis-nous tout."
                        value={customMessage}
                        onChange={(e) => setCustomMessage(e.target.value)}
                        className="nb-field w-full min-h-[100px] p-3.5 bg-white border-2 border-[#0D0D0D] text-[#0D0D0D] text-base font-semibold resize-y"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={loading}
                className="no-invert w-full h-14 bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] border-2 border-[#0D0D0D] font-black text-sm uppercase tracking-[0.06em] transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                style={{ color: "#FFF8EC" }}
              >
                <CreditCard className="w-5 h-5" style={{ color: "#FFF8EC" }} aria-hidden="true" />
                <span style={{ color: "#FFF8EC" }}>
                  {loading
                    ? "Préparation du paiement..."
                    : `Acheter la carte cadeau (${effectiveAmount.toFixed(2).replace(".", ",")} €)`}
                </span>
              </button>
            </form>
          </div>
        )}
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}

export default function CarteCadeauClient({
  initialSearchParams = {},
}: {
  initialSearchParams?: Record<string, string | undefined>;
}) {
  return <GiftCardContent initialSearchParams={initialSearchParams} />;
}
