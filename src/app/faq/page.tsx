import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getPageSeoMetadata } from "@/lib/seoPages";
import { FAQ_DELIVERY_ANSWER } from "@/lib/deliveryEstimate";

export async function generateMetadata(): Promise<Metadata> {
  return getPageSeoMetadata("faq");
}

import JsonLdScript from "@/components/JsonLdScript";
import { getFaqJsonLd } from "@/lib/jsonLd";

export default function FAQPage() {
  const faqSections = [
    {
      title: "Les articles & Impression 3D 🛠️",
      items: [
        {
          q: "Je vois des lignes sur mes articles, c'est normal ?",
          a: "Les objets que vous trouverez sur Spoolio sont imprimés en 3D avec la technologie 'FDM'. Avec cette technologie, l'imprimante chauffe un filament de plastique (PLA) et le dépose sur le plateau, couche par couche. Les lignes que vous voyez sont les différentes couches d'impression, et c'est donc tout à fait normal. Chez Spoolio, on essaie de trouver le meilleur compromis réglage / temps d'impression, pour offrir une bonne qualité de produit sans pour autant prendre 10 jours pour un axolot :)"
        },
        {
          q: "Mon objet est sale, comment je peux le nettoyer ?",
          a: "Le plastique utilisé est du PLA (acide polylactique) et est, comme toute matière, un peu salissante. Pour le nettoyer, vous pouvez utiliser de l'eau froide et du savon (liquide vaisselle, gel douche, peu importe). Attention : le PLA devient malléable à partir de 40°C, privilégiez donc une eau froide, plutôt que la bouilloire. De même, ne placez surtout pas les objets au lave-vaisselle."
        },
        {
          q: "Quels types de produits proposez-vous ?",
          a: "Nous proposons une gamme variée de produits imprimés en 3D, allant des animaux articulés aux décorations murales, en passant par des pochettes surprises et des accessoires fun."
        },
        {
          q: "Puis-je personnaliser les produits ?",
          a: "Oui ! Certains de nos produits, comme les prénoms en 3D ou les porte-clés, sont personnalisables. Indiquez vos préférences lors de la commande."
        }
      ]
    },
    {
      title: "Commandes & Livraison 📦",
      items: [
        {
          q: "Où puis-je commander vos produits ?",
          a: "Tous nos produits sont disponibles sur notre boutique en ligne Spoolio.fr."
        },
        {
          q: "Quels sont les délais de livraison ?",
          a: FAQ_DELIVERY_ANSWER
        },
        {
          q: "Livrez-vous à l’international ?",
          a: "Actuellement, nous livrons en France et en Belgique afin de conserver des tarifs de livraison raisonnables. Contactez-nous si vous êtes hors de ces zones pour voir ce que nous pouvons faire."
        },
        {
          q: "Combien coûtent les frais de livraison ?",
          a: "Les frais de livraison dépendent du poids et de la destination de votre commande. Consultez notre page dédiée ou l'étape panier pour plus de détails. Nous cherchons constamment les meilleurs rapports qualité-prix pour vous expédier vos produits."
        }
      ]
    },
    {
      title: "Paiements 💳",
      items: [
        {
          q: "Quels modes de paiement acceptez-vous ?",
          a: "Nous acceptons les paiements sécurisés par carte bancaire (Visa, Mastercard, etc.) et PayPal."
        },
        {
          q: "Mes informations de paiement sont-elles sécurisées ?",
          a: "Oui, toutes les transactions sur notre site sont sécurisées grâce à un système de cryptage SSL et à un système de paiement qui intègre les dernières normes de sécurité (Stripe / PayPal)."
        }
      ]
    },
    {
      title: "Retours & Garanties 🔄",
      items: [
        {
          q: "Puis-je retourner un produit ?",
          a: "Oui, vous pouvez retourner un produit non personnalisé sous 14 jours après réception, à condition qu’il soit dans son état d’origine. Les frais de retour sont à votre charge."
        },
        {
          q: "Que faire si mon produit est défectueux ?",
          a: "Contactez-nous dans les 7 jours suivant la réception avec une photo du défaut, et nous trouverons une solution (remplacement ou remboursement)."
        }
      ]
    },
    {
      title: "Spécificités, Résistance & Sécurité 🎒",
      items: [
        {
          q: "Comment la résistance et la solidité des objets sont-elles garanties ?",
          a: "Chaque modèle est rigoureusement testé et évalué par mes soins en atelier avant d'être proposé sur la boutique. Je vérifie personnellement la résistance mécanique des axes, la flexibilité des articulations et la tenue des parois sous manipulation répétée afin de garantir une robustesse optimale au quotidien. Bien que nos créations artisanales ne fassent pas l'objet d'un marquage CE (qui concerne les jouets industriels certifiés en laboratoire), elles bénéficient d'un contrôle qualité direct et exigeant."
        },
        {
          q: "Les produits sont-ils adaptés aux enfants ?",
          a: "Nos créations sont conçues pour être manipulées au quotidien et sont fabriquées en PLA végétal sain sans perturbateurs endocriniens. Cependant, en tant qu'objets d'artisanat d'atelier sans certification CE jouet, et en raison de petites pièces articulées ou d'éléments amovibles sur certains modèles, ils sont déconseillés aux enfants de moins de 14 ans sans la surveillance d'un adulte."
        },
        {
          q: "Quelle matière utilises-tu ?",
          a: "Nos produits sont imprimés avec du PLA biosourcé, à base d'amidon de maïs ou de canne à sucre. C'est une fabrication française réalisée couche par couche à la commande dans notre atelier à Comines (59), avec zéro surstock."
        }
      ]
    }
  ];

  return (
    <div className="relative min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col items-center selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      <JsonLdScript data={getFaqJsonLd(faqSections)} id="faq-page-jsonld" />

      <Header variant="home-light" />

      {/* Un seul bandeau de couleur en haut de page */}
      <section className="w-full bg-[#FFD23F] border-b-2 border-[#0D0D0D] pt-24 sm:pt-28 pb-8 sm:pb-10">
        <div className="max-w-[960px] mx-auto px-5 sm:px-8">
          <h1 className="font-be-vietnam font-black uppercase text-3xl sm:text-5xl lg:text-6xl leading-[0.95] tracking-[-0.03em] text-[#0D0D0D]">
            Questions fréquentes
          </h1>
          <p className="mt-3 text-sm sm:text-base font-bold text-[#0D0D0D] max-w-xl">
            Trouve ici toutes les réponses à tes questions à propos de Spoolio. S&apos;il en manque, écris-nous sur notre page de contact !
          </p>
        </div>
      </section>

      <main className="w-full max-w-[960px] px-5 sm:px-8 pt-10 pb-16 relative z-10 flex-grow">
        <div className="flex flex-col gap-10">
          {faqSections.map((section, idx) => (
            <div key={idx} className="flex flex-col gap-3">
              <h2 className="text-lg sm:text-xl font-black uppercase tracking-[-0.02em] text-[#0D0D0D] border-b-2 border-[#0D0D0D] pb-2">
                {section.title}
              </h2>

              <div className="flex flex-col divide-y-2 divide-[#0D0D0D] border-2 border-[#0D0D0D] bg-white">
                {section.items.map((item, itemIdx) => (
                  <div key={itemIdx} className="p-5 sm:p-6">
                    <h3 className="text-sm sm:text-base font-black text-[#0D0D0D] mb-2">
                      {item.q}
                    </h3>
                    <p className="text-xs sm:text-sm font-medium text-[#0D0D0D]/85 leading-relaxed">
                      {item.a}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
