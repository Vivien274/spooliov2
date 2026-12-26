"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function ContactClient() {
  const searchParams = useSearchParams();
  const paramSubject = searchParams.get("subject");
  const paramMessage = searchParams.get("message");
  const paramProduct = searchParams.get("product");

  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [subject, setSubject] = useState<string>(() => {
    if (paramSubject === "specs") return "specs";
    if (paramSubject) return paramSubject;
    return "general";
  });
  const [message, setMessage] = useState<string>(() => paramMessage || "");
  const [productName, setProductName] = useState<string>(() => paramProduct || "");
  const [loading, setLoading] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (paramSubject === "specs") setSubject("specs");
    else if (paramSubject) setSubject(paramSubject);
    if (paramMessage) setMessage(paramMessage);
    if (paramProduct) setProductName(paramProduct);
  }, [paramSubject, paramMessage, paramProduct]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMessage(null);

    const subjectLabel =
      subject === "order"
        ? "Ma commande"
        : subject === "custom"
        ? "Projet personnalisé"
        : subject === "specs"
        ? `Caractéristiques produit (${productName || "demande"})`
        : "Question générale";

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          subject: subjectLabel,
          message
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Une erreur est survenue.");
      }

      setSuccessMessage(data.message);
      // Reset form
      setName("");
      setEmail("");
      setMessage("");
      setSubject("general");
    } catch (err: any) {
      setError(err.message || "Erreur de connexion.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col justify-between selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      <Header variant="home-light" />

      {/* Un seul bandeau de couleur en haut de page */}
      <section className="w-full bg-[#7CC6FF] border-b-2 border-[#0D0D0D] pt-24 sm:pt-28 pb-8 sm:pb-10">
        <div className="max-w-[1000px] mx-auto px-5 sm:px-8">
          <nav className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D]/75 mb-4 select-none">
            <Link href="/" className="hover:text-[#0D0D0D] transition-colors">
              Accueil
            </Link>
            <span>/</span>
            <span className="text-[#0D0D0D]">Contact</span>
          </nav>

          <h1 className="font-be-vietnam font-black uppercase text-3xl sm:text-5xl lg:text-6xl leading-[0.95] tracking-[-0.03em] text-[#0D0D0D]">
            Contacte l&apos;atelier
          </h1>
          <p className="mt-3 text-sm sm:text-base font-bold text-[#0D0D0D] max-w-xl">
            Pour une question sur une commande, un projet d&apos;impression 3D personnalisé ou juste pour dire bonjour, on te répond vite !
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-[1000px] w-full mx-auto px-5 sm:px-8 pt-10 pb-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Column 1: Info Cards (1/3 width) */}
          <div className="md:col-span-1 flex flex-col gap-4">
            <div className="bg-white border-2 border-[#0D0D0D] p-5 flex flex-col gap-1.5">
              <span className="text-[10px] font-black text-[#0D0D0D]/70 uppercase tracking-[0.08em]">E-mail de support</span>
              <a
                href="mailto:contact@spoolio.fr"
                className="text-xs text-zinc-950 hover:text-[#ff4f00] font-bold transition-colors"
              >
                contact@spoolio.fr
              </a>
            </div>

            <div className="bg-white border border-zinc-200/90 rounded-2xl p-5 flex flex-col gap-2 shadow-xs">
              <span className="text-lg">📍</span>
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Notre atelier</span>
              <span className="text-xs text-zinc-900 font-bold leading-normal">
                Comines (59560)<br />
                Nord, France 🇫🇷
              </span>
            </div>

            <div className="bg-white border border-zinc-200/90 rounded-2xl p-5 flex flex-col gap-2 shadow-xs">
              <span className="text-lg">⏰</span>
              <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Horaires de réponse</span>
              <span className="text-xs text-zinc-900 font-bold leading-normal">
                Du Lundi au Vendredi<br />
                9h00 &rarr; 17h00
              </span>
            </div>
          </div>

          {/* Column 2: Form (2/3 width) */}
          <div className="md:col-span-2 bg-white border border-zinc-200/90 rounded-3xl p-6 md:p-8 shadow-xs">
            {successMessage ? (
              <div className="p-6 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-center text-xs font-sans flex flex-col gap-3">
                <span className="text-2xl">🎉</span>
                <p className="font-bold leading-relaxed">{successMessage}</p>
                <button
                  onClick={() => setSuccessMessage(null)}
                  className="mt-2 text-[11px] text-emerald-700 hover:text-emerald-950 transition-colors font-bold uppercase tracking-wider underline cursor-pointer"
                >
                  Envoyer un autre message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4 font-sans text-xs">
                {productName && (
                  <div className="p-3.5 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-between gap-3 text-xs text-orange-950 font-bold">
                    <div className="flex items-center gap-2">
                      <span className="text-base select-none">📦</span>
                      <span>Demande de caractéristiques pour : <strong className="text-[#ff4f00] font-black">{productName}</strong></span>
                    </div>
                    <span className="text-[10px] font-mono uppercase font-bold text-orange-700 bg-orange-100/80 px-2 py-0.5 rounded-full shrink-0">
                      Prérempli
                    </span>
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-zinc-700">
                    Votre nom *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jean Dupont"
                    className="h-11 border border-zinc-200 bg-zinc-50 rounded-xl px-3 outline-none transition-colors text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:border-[#ff4f00] focus:ring-2 focus:ring-[#ff4f00]/10"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-zinc-700">
                    Votre adresse e-mail *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jean@exemple.com"
                    className="h-11 border border-zinc-200 bg-zinc-50 rounded-xl px-3 outline-none transition-colors text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:border-[#ff4f00] focus:ring-2 focus:ring-[#ff4f00]/10"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-zinc-700">
                    Sujet de votre message
                  </label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="h-11 border border-zinc-200 bg-zinc-50 rounded-xl px-3 outline-none transition-colors appearance-none cursor-pointer text-zinc-900 focus:bg-white focus:border-[#ff4f00] focus:ring-2 focus:ring-[#ff4f00]/10"
                  >
                    <option value="general">Question générale / Renseignement</option>
                    <option value="specs">Caractéristiques produit (taille, poids, matière...)</option>
                    <option value="order">Ma commande / Suivi de colis</option>
                    <option value="custom">Demande d&apos;impression 3D personnalisée</option>
                    <option value="bug">Signaler un bug sur le site</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-zinc-700">
                    Votre message *
                  </label>
                  <textarea
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Comment pouvons-nous vous aider ?"
                    className="border border-zinc-200 bg-zinc-50 rounded-xl p-3 outline-none transition-colors resize-y leading-relaxed font-sans text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:border-[#ff4f00] focus:ring-2 focus:ring-[#ff4f00]/10"
                  />
                </div>

                {error && (
                  <div className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-xl font-sans">
                    ⚠️ {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 flex items-center justify-center bg-[#ff4f00] hover:bg-[#e04500] disabled:opacity-50 text-white text-sm font-bold rounded-full transition-all shadow-md shadow-[#ff4f00]/20 mt-2 cursor-pointer font-outfit"
                >
                  {loading ? (
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : (
                    "Envoyer le message"
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
