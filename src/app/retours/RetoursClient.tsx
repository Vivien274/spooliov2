"use client";

import { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { NbInput, NbTextarea, NbButton, NbAlert } from "@/components/ui/nb";

interface RetoursErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
}

export default function RetoursClient() {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    orderId: "",
    message: "",
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [success, setSuccess] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<RetoursErrors>({});

  const validate = (): boolean => {
    const next: RetoursErrors = {};
    if (!formData.firstName.trim()) next.firstName = "Indique ton prénom.";
    if (!formData.lastName.trim()) next.lastName = "Indique ton nom.";
    const cleanEmail = formData.email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      next.email = "Indique une adresse e-mail valide.";
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      const res = await fetch("/api/contact/retraction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        setSuccess(true);
        setFormData({
          firstName: "",
          lastName: "",
          email: "",
          orderId: "",
          message: "",
        });
        setFieldErrors({});
      } else {
        const data = await res.json();
        setError(data.error || "Une erreur est survenue.");
      }
    } catch {
      setError("Erreur réseau. Réessaie dans un instant.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col justify-between selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      <Header variant="home-light" />

      <section className="w-full bg-[#FFD23F] border-b-2 border-[#0D0D0D] pt-24 sm:pt-28 pb-8 sm:pb-10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black uppercase tracking-[-0.03em] text-[#0D0D0D] leading-[0.95]">
            Retours &amp; Rétractation
          </h1>
        </div>
      </section>

      <main className="w-full max-w-[900px] mx-auto px-5 sm:px-8 pt-10 pb-20 flex-1 space-y-12">
        <div className="p-6 md:p-8 bg-white border-2 border-[#0D0D0D] text-[#0D0D0D] space-y-5 text-sm md:text-base leading-relaxed font-medium">
          <p>
            La présente politique de retour et de rétractation définit les conditions dans lesquelles vous pouvez exercer votre droit de rétractation auprès de Spoolio, conformément au Code de la consommation français.
          </p>

          <h2 className="text-base sm:text-lg font-black text-[#0D0D0D] uppercase border-b-2 border-[#0D0D0D] pb-2">
            1. Droit de rétractation : délai et conditions
          </h2>
          <p>
            Conformément à l&apos;article L. 221-18 du Code de la consommation, vous disposez d&apos;un délai de <strong>quatorze (14) jours calendaires</strong> pour exercer votre droit de rétractation, sans avoir à justifier de motifs ni à payer de pénalités.
          </p>
          <p>
            Le délai de 14 jours court à compter du lendemain de la réception de votre commande. Si le délai expire un samedi, un dimanche ou un jour férié, il est prorogé jusqu&apos;au premier jour ouvrable suivant.
          </p>

          <h2 className="text-base sm:text-lg font-black text-[#0D0D0D] uppercase border-b-2 border-[#0D0D0D] pb-2">
            2. Exclusions au droit de rétractation
          </h2>
          <ul className="list-disc pl-5 space-y-2 text-sm">
            <li>
              <strong>Produits ouverts ou endommagés :</strong> les objets doivent être renvoyés intacts dans leur emballage d&apos;origine.
            </li>
            <li>
              <strong>Biens nettement personnalisés :</strong> les créations sur-mesure ou gravées sont exclues du droit de rétractation dès le début de leur fabrication.
            </li>
          </ul>

          <h2 className="text-base sm:text-lg font-black text-[#0D0D0D] uppercase border-b-2 border-[#0D0D0D] pb-2">
            3. Procédure de rétractation
          </h2>
          <p>
            Remplis le formulaire ci-dessous pour enregistrer ta demande. Un accusé de réception est envoyé par e-mail, puis tu disposes de 14 jours pour renvoyer les produits intacts à l&apos;atelier.
          </p>

          <h2 className="text-base sm:text-lg font-black text-[#0D0D0D] uppercase border-b-2 border-[#0D0D0D] pb-2">
            4. Frais de retour &amp; remboursement
          </h2>
          <p>
            Sauf erreur de notre part, les frais de retour sont à la charge du client. Dès réception et contrôle de l&apos;état des produits, le remboursement intégral est effectué sous 14 jours maximum via le moyen de paiement initial.
          </p>
        </div>

        <section className="space-y-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-[-0.02em] text-[#0D0D0D]">
              Demande de rétractation en ligne
            </h2>
            <p className="text-sm text-[#0D0D0D]/80 mt-2 leading-relaxed font-medium">
              Tu as changé d&apos;avis ? Tu disposes de 14 jours après réception pour demander un retour.
            </p>
          </div>

          {success ? (
            <NbAlert variant="success" title="Demande envoyée">
              Un e-mail d&apos;accusé de réception vient de t&apos;être envoyé. Tu disposes de 14 jours pour renvoyer tes produits intacts à notre atelier.
            </NbAlert>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <NbInput
                  id="retour-firstname"
                  type="text"
                  required
                  label="Ton prénom"
                  value={formData.firstName}
                  onChange={(e) => {
                    setFormData({ ...formData, firstName: e.target.value });
                    if (fieldErrors.firstName) {
                      setFieldErrors((p) => ({ ...p, firstName: undefined }));
                    }
                  }}
                  placeholder="Camille"
                  error={fieldErrors.firstName}
                />
                <NbInput
                  id="retour-lastname"
                  type="text"
                  required
                  label="Ton nom"
                  value={formData.lastName}
                  onChange={(e) => {
                    setFormData({ ...formData, lastName: e.target.value });
                    if (fieldErrors.lastName) {
                      setFieldErrors((p) => ({ ...p, lastName: undefined }));
                    }
                  }}
                  placeholder="Dupont"
                  error={fieldErrors.lastName}
                />
              </div>

              <NbInput
                id="retour-email"
                type="email"
                required
                label="Ton e-mail"
                value={formData.email}
                onChange={(e) => {
                  setFormData({ ...formData, email: e.target.value });
                  if (fieldErrors.email) {
                    setFieldErrors((p) => ({ ...p, email: undefined }));
                  }
                }}
                placeholder="camille@exemple.fr"
                error={fieldErrors.email}
              />

              <NbInput
                id="retour-order"
                type="text"
                label="Numéro de commande (optionnel)"
                value={formData.orderId}
                onChange={(e) => setFormData({ ...formData, orderId: e.target.value })}
                placeholder="Ex : SP-12345"
                className="uppercase"
              />

              <NbTextarea
                id="retour-message"
                label="Ton message"
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                placeholder="Dis-nous tout."
                rows={4}
              />

              {error && <NbAlert variant="error">{error}</NbAlert>}

              <NbButton
                type="submit"
                variant="black"
                size="lg"
                disabled={loading}
                className="w-full sm:w-auto sm:min-w-[220px]"
              >
                {loading ? "Envoi..." : "Envoyer"}
              </NbButton>
            </form>
          )}
        </section>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
