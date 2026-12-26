"use client";

import { useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {
  NbInput,
  NbSelect,
  NbTextarea,
  NbButton,
  NbAlert,
} from "@/components/ui/nb";

interface ProFieldErrors {
  name?: string;
  email?: string;
  projectDesc?: string;
}

export default function ProClient() {
  const [name, setName] = useState<string>("");
  const [company, setCompany] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [clientType, setClientType] = useState<string>("association");
  const [quantity, setQuantity] = useState<string>("");
  const [projectDesc, setProjectDesc] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ProFieldErrors>({});

  const validateFields = (): boolean => {
    const next: ProFieldErrors = {};
    if (!name.trim()) next.name = "Indique ton nom.";
    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      next.email = "Indique une adresse e-mail valide.";
    }
    if (!projectDesc.trim()) next.projectDesc = "Décris ton projet avant d'envoyer.";
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    if (!validateFields()) return;

    setLoading(true);
    try {
      const res = await fetch("/api/contact-pro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          company: company.trim(),
          email: email.trim(),
          phone: phone.trim(),
          clientType,
          quantity: quantity.trim(),
          projectDesc: projectDesc.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Une erreur est survenue.");
      }

      setSuccessMessage(data.message);
      setName("");
      setCompany("");
      setEmail("");
      setPhone("");
      setQuantity("");
      setProjectDesc("");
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

      <section className="w-full bg-[#FFD23F] border-b-2 border-[#0D0D0D] pt-24 sm:pt-28 pb-10 sm:pb-12">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <nav className="flex items-center gap-2 text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D]/75 mb-4 select-none">
            <Link href="/" className="hover:text-[#0D0D0D] transition-colors">
              Accueil
            </Link>
            <span>/</span>
            <span className="text-[#0D0D0D]">Espace Professionnels</span>
          </nav>

          <h1 className="font-be-vietnam font-black uppercase text-3xl sm:text-5xl lg:text-6xl leading-[0.95] tracking-[-0.03em] text-[#0D0D0D] max-w-4xl">
            Spoolio pour les professionnels
          </h1>
          <p className="mt-4 text-sm sm:text-base font-bold text-[#0D0D0D] max-w-2xl leading-relaxed">
            Spoolio accompagne les professionnels, associations et créateurs dans la conception et la fabrication d&apos;objets personnalisés, 3D sur-mesure et petites séries en PLA biosourcé à Comines.
          </p>
          <div className="mt-6">
            <a
              href="#contact-form"
              className="no-invert inline-flex items-center justify-center h-12 px-7 text-xs sm:text-sm font-black uppercase tracking-[0.05em] text-[#FFF8EC] bg-[#0D0D0D] hover:bg-[#FF5500] border-2 border-[#0D0D0D] transition-colors"
              style={{ color: "#FFF8EC" }}
            >
              <span style={{ color: "#FFF8EC" }}>Parler de mon projet →</span>
            </a>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-12 pt-12 pb-20 space-y-16">
        <section>
          <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-[-0.025em] text-[#0D0D0D] mb-8">
            À qui s&apos;adresse l&apos;offre Pro ?
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                title: "Clubs sportifs & associations",
                desc: "Valorisez vos événements, fédérez vos membres ou offrez des récompenses uniques. Nous créons des goodies de club personnalisés à votre logo, des porte-clés et des badges de fidélité en petite ou moyenne série.",
                examples: "Porte-clés logotés, jetons de caddie personnalisés, médailles en PLA biosourcé.",
              },
              {
                title: "Fleuristes & décorateurs",
                desc: "Présentez vos créations de manière nette et durable. Nous fabriquons des supports d'étiquettes de prix, des pinces pour plantes, des pots auto-irrigants et des accessoires de décoration sur-mesure.",
                examples: "Piquets de prix gravés, supports de fioles, cache-pots.",
              },
              {
                title: "Artisans, créateurs & commerces",
                desc: "Donnez de la visibilité à vos produits sur les comptoirs. Nous concevons des porte-savons logotés (en partenariat avec des savonneries comme Cyaness), des présentoirs de comptoir et des enseignes.",
                examples: "Enseignes de comptoir, porte-savons de marque, supports de cartes de visite.",
              },
              {
                title: "Entreprises & CSE",
                desc: "Faites le choix de cadeaux d'affaires imprimés en France en PLA biosourcé qui se démarquent des goodies importés. Offrez à vos équipes ou partenaires des objets utiles et fabriqués localement.",
                examples: "Supports de téléphone de bureau, organiseurs personnalisés, badges nominatifs.",
              },
            ].map((client, idx) => (
              <div
                key={idx}
                className="bg-white border-2 border-[#0D0D0D] p-6 sm:p-8 flex flex-col gap-4"
              >
                <h3 className="text-lg sm:text-xl font-black uppercase text-[#0D0D0D] leading-tight">
                  {client.title}
                </h3>
                <p className="text-sm sm:text-base text-[#0D0D0D]/80 leading-relaxed font-medium">
                  {client.desc}
                </p>
                <div className="mt-auto pt-4 border-t-2 border-[#0D0D0D]">
                  <span className="text-[11px] font-black text-[#0D0D0D]/70 uppercase tracking-[0.06em] block mb-1">
                    Applications :
                  </span>
                  <span className="text-xs sm:text-sm text-[#0D0D0D] font-bold block">
                    {client.examples}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-[-0.025em] text-[#0D0D0D] mb-8">
            Nos savoir-faire &amp; prestations
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                title: "Objets personnalisés",
                desc: "Des objets adaptés à votre identité : intégration de votre logo, de votre texte ou de vos couleurs spécifiques.",
              },
              {
                title: "Produits sur-mesure",
                desc: "Un besoin ou un usage particulier ? Nous concevons ensemble des objets uniques pensés pour répondre à une problématique concrète.",
              },
              {
                title: "Petites séries",
                desc: "Idéal pour tester un produit, équiper une boutique ou lancer une collection. Aucun minimum industriel requis.",
              },
              {
                title: "Prototypage & validation",
                desc: "Avant de lancer la fabrication, nous testons et ajustons les dimensions et l'usage pour un produit 100 % fonctionnel.",
              },
              {
                title: "PLA biosourcé",
                desc: "Toutes nos créations pro sont imprimées en PLA biosourcé avec une finition soignée et constante.",
              },
              {
                title: "Atelier local",
                desc: "Conçu et fabriqué directement dans notre atelier du Nord à Comines, garantissant réactivité et circuits courts.",
              },
            ].map((service, idx) => (
              <div
                key={idx}
                className="bg-white border-2 border-[#0D0D0D] p-6 flex flex-col gap-2"
              >
                <span className="text-xs font-black uppercase tracking-[0.08em] text-[#FF5500]">
                  0{idx + 1}
                </span>
                <h3 className="text-base font-black uppercase text-[#0D0D0D]">
                  {service.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#0D0D0D]/80 font-medium leading-relaxed">
                  {service.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border-2 border-[#0D0D0D] p-6 sm:p-10 flex flex-col md:flex-row gap-8 items-center">
          <div className="flex-1 space-y-4">
            <span className="inline-block px-3 py-1 bg-[#FFD23F] border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-[0.06em] text-[#0D0D0D]">
              Partenariat Artisan Pro
            </span>
            <h3 className="text-2xl sm:text-3xl font-black uppercase text-[#0D0D0D] leading-tight">
              Cyaness &amp; Spoolio : des porte-savons sur-mesure en PLA biosourcé
            </h3>
            <p className="text-sm sm:text-base text-[#0D0D0D]/80 font-medium leading-relaxed">
              Cynthia, fondatrice de la savonnerie artisanale <strong>Cyaness</strong>, a fait appel à Spoolio pour concevoir des porte-savons entièrement personnalisés en PLA biosourcé de Comines, adaptés à ses formats de savons et floqués de sa marque.
            </p>
            <a
              href="https://cyaness.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-sm font-black uppercase underline underline-offset-4 text-[#0D0D0D] hover:text-[#FF5500] transition-colors pt-1"
            >
              Découvrir le site de Cyaness →
            </a>
          </div>
          <div className="w-full md:w-2/5 bg-[#FFF8EC] border-2 border-[#0D0D0D] p-6 text-sm sm:text-base text-[#0D0D0D] leading-relaxed">
            <p className="font-semibold">
              &laquo;&nbsp;Nous adorons l&apos;aspect personnalisable de nos porte-savons et de nos futures boîtes de transport, un vrai plus pour nos clients ! Un projet porteur de sens.&nbsp;&raquo;
            </p>
            <span className="block text-xs font-black uppercase tracking-[0.08em] mt-4">
              Cynthia — Savonnerie Cyaness
            </span>
          </div>
        </section>

        <section id="contact-form" className="max-w-2xl">
          <h2 className="text-2xl sm:text-4xl font-black uppercase tracking-[-0.025em] text-[#0D0D0D] mb-2">
            Parle-nous de ton projet
          </h2>
          <p className="text-sm sm:text-base text-[#0D0D0D]/80 font-medium mb-8 leading-relaxed">
            Décris ton besoin en personnalisation, sur-mesure ou prototypage. On te répond avec une étude de faisabilité et un devis.
          </p>

          {successMessage ? (
            <NbAlert variant="success" title="Demande envoyée">
              <p className="mb-3">{successMessage}</p>
              <button
                type="button"
                onClick={() => setSuccessMessage(null)}
                className="text-xs font-black uppercase tracking-[0.06em] underline underline-offset-4 cursor-pointer"
              >
                Envoyer une autre demande
              </button>
            </NbAlert>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <NbInput
                  id="pro-name"
                  type="text"
                  required
                  label="Ton nom"
                  placeholder="Camille Dupont"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
                  }}
                  error={fieldErrors.name}
                />
                <NbInput
                  id="pro-company"
                  type="text"
                  label="Entreprise ou structure"
                  placeholder="Club, fleuriste, association..."
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <NbInput
                  id="pro-email"
                  type="email"
                  required
                  label="Ton e-mail"
                  placeholder="nom@entreprise.fr"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
                  }}
                  error={fieldErrors.email}
                />
                <NbInput
                  id="pro-phone"
                  type="tel"
                  label="Téléphone"
                  placeholder="06 00 00 00 00"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <NbSelect
                  id="pro-type"
                  label="Secteur"
                  value={clientType}
                  onChange={(e) => setClientType(e.target.value)}
                >
                  <option value="association">Association / Club Sportif</option>
                  <option value="fleuriste">Fleuriste / Créateur floral</option>
                  <option value="artisan">Artisan / Commerce local</option>
                  <option value="entreprise">Entreprise / CSE / Bureau</option>
                  <option value="autre">Autre profil</option>
                </NbSelect>
                <NbInput
                  id="pro-qty"
                  type="text"
                  label="Quantité estimée (optionnel)"
                  placeholder="ex : 10, 50, 100..."
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>

              <NbTextarea
                id="pro-desc"
                required
                rows={4}
                label="Ton message"
                placeholder="Dis-nous tout."
                value={projectDesc}
                onChange={(e) => {
                  setProjectDesc(e.target.value);
                  if (fieldErrors.projectDesc) {
                    setFieldErrors((p) => ({ ...p, projectDesc: undefined }));
                  }
                }}
                error={fieldErrors.projectDesc}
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
                  {loading ? "Envoi..." : "Envoyer"}
                </NbButton>
              </div>
            </form>
          )}
        </section>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
