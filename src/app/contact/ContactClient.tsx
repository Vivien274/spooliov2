"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {
  NbInput,
  NbTextarea,
  NbSelect,
  NbButton,
  NbAlert,
} from "@/components/ui/nb";

interface FieldErrors {
  name?: string;
  email?: string;
  message?: string;
}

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
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (paramSubject === "specs") setSubject("specs");
    else if (paramSubject) setSubject(paramSubject);
    if (paramMessage) setMessage(paramMessage);
    if (paramProduct) setProductName(paramProduct);
  }, [paramSubject, paramMessage, paramProduct]);

  const validateFields = (): boolean => {
    const nextErrors: FieldErrors = {};
    if (!name.trim()) {
      nextErrors.name = "Indique ton nom.";
    }
    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.email = "Indique une adresse e-mail valide.";
    }
    if (!message.trim()) {
      nextErrors.message = "Écris ton message avant d'envoyer.";
    }
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (!validateFields()) return;

    setLoading(true);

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
          name: name.trim(),
          email: email.trim(),
          subject: subjectLabel,
          message: message.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Une erreur est survenue.");
      }

      setSuccessMessage(data.message);
      setName("");
      setEmail("");
      setMessage("");
      setSubject("general");
      setFieldErrors({});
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
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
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
            Une question sur une commande, un projet d&apos;impression 3D sur-mesure ou un simple bonjour ? On te répond vite.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-[1440px] w-full mx-auto pl-8 pr-5 sm:px-8 lg:px-12 pt-10 sm:pt-14 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          {/* Colonne gauche : 3 lignes de texte sans cadres ni emojis */}
          <div className="lg:col-span-4 space-y-5 pt-1">
            <p className="text-base sm:text-lg font-black text-[#0D0D0D] leading-snug">
              E-mail :{" "}
              <a
                href="mailto:contact@spoolio.fr"
                className="underline underline-offset-4 hover:text-[#FF5500] transition-colors"
              >
                contact@spoolio.fr
              </a>
            </p>
            <p className="text-base sm:text-lg font-bold text-[#0D0D0D] leading-snug">
              Atelier à Comines (59560), Nord
            </p>
            <p className="text-base sm:text-lg font-bold text-[#0D0D0D] leading-snug">
              Du lundi au vendredi, 9h – 17h
            </p>
          </div>

          {/* Colonne droite : formulaire directement sur le fond crème, sans grand cadre */}
          <div className="lg:col-span-8 max-w-2xl w-full">
            {successMessage ? (
              <NbAlert variant="success" title="Message envoyé">
                <p className="mb-3">{successMessage}</p>
                <button
                  type="button"
                  onClick={() => setSuccessMessage(null)}
                  className="text-xs font-black uppercase tracking-[0.06em] underline underline-offset-4 hover:text-[#FF5500] cursor-pointer"
                >
                  Envoyer un autre message
                </button>
              </NbAlert>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
                {productName && (
                  <div className="p-4 bg-[#FFD23F] border-2 border-[#0D0D0D] flex items-center justify-between gap-3 text-sm font-bold text-[#0D0D0D]">
                    <span>
                      Demande de caractéristiques pour : <strong>{productName}</strong>
                    </span>
                    <span className="text-[11px] font-black uppercase tracking-[0.06em] px-2 py-0.5 bg-white border-2 border-[#0D0D0D] shrink-0">
                      Prérempli
                    </span>
                  </div>
                )}

                <NbInput
                  id="contact-name"
                  type="text"
                  required
                  label="Ton nom"
                  placeholder="Camille Dupont"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) {
                      setFieldErrors((prev) => ({ ...prev, name: undefined }));
                    }
                  }}
                  error={fieldErrors.name}
                />

                <NbInput
                  id="contact-email"
                  type="email"
                  required
                  label="Ton e-mail"
                  placeholder="camille@exemple.fr"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }
                  }}
                  error={fieldErrors.email}
                />

                <NbSelect
                  id="contact-subject"
                  label="Sujet"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                >
                  <option value="general">Question générale / Renseignement</option>
                  <option value="specs">Caractéristiques produit (taille, poids, matière...)</option>
                  <option value="order">Ma commande / Suivi de colis</option>
                  <option value="custom">Demande d&apos;impression 3D personnalisée</option>
                  <option value="bug">Signaler un bug sur le site</option>
                </NbSelect>

                <NbTextarea
                  id="contact-message"
                  required
                  rows={5}
                  label="Ton message"
                  placeholder="Dis-nous tout."
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (fieldErrors.message) {
                      setFieldErrors((prev) => ({ ...prev, message: undefined }));
                    }
                  }}
                  error={fieldErrors.message}
                />

                {error && <NbAlert variant="error">{error}</NbAlert>}

                <div className="pt-1">
                  <NbButton
                    type="submit"
                    variant="black"
                    size="lg"
                    disabled={loading}
                    className="w-full sm:w-auto sm:min-w-[220px]"
                  >
                    {loading ? "Envoi..." : "Envoyer"}
                  </NbButton>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
