import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { createPageMetadata } from "@/lib/seoMetadata";

export const metadata: Metadata = createPageMetadata({
  title: "Mentions Légales | Spoolio",
  description: "Informations légales et mentions obligatoires concernant l'éditeur du site Spoolio, entreprise artisanale à Comines.",
  canonicalPath: "/mentions-legales",
});

export default function MentionsLegalesPage() {
  return (
    <div className="relative min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col items-center selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      <Header variant="home-light" />

      <main className="w-full max-w-[820px] px-5 sm:px-8 pt-28 lg:pt-32 pb-16 relative z-10 flex-grow">
        <div className="border-b-2 border-[#0D0D0D] pb-4 mb-8">
          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-[-0.025em] text-[#0D0D0D]">
            Mentions Légales
          </h1>
        </div>

        <div className="text-[#0D0D0D]/90 space-y-6 text-sm leading-relaxed">
          <p>
            Conformément aux dispositions de la loi n° 2004-575 du 21 juin 2004 pour la confiance en l'économie numérique (LCEN), il est précisé aux utilisateurs du site Spoolio l'identité des différents intervenants dans le cadre de sa réalisation et de son suivi.
          </p>

          <h2 className="text-base sm:text-lg font-bold text-zinc-950 uppercase font-antonio border-b border-zinc-100 pb-2 tracking-wide">
            Edition du site
          </h2>
          <p>
            Le présent site, accessible à l’URL <strong>www.spoolio.fr</strong> (le « Site »), est édité par :
          </p>
          <p>
            <strong>Vivien BOCQUELET</strong>, résidant au 40 rue du Hoccart, 59560 Comines, de nationalité Française, immatriculé à l'entreprise individuelle sous le numéro RCS Lille Métropole 840 388 201.
          </p>

          <h2 className="text-base sm:text-lg font-bold text-zinc-950 uppercase font-antonio border-b border-zinc-100 pb-2 tracking-wide">
            Hébergement
          </h2>
          <p>
            Le Site est hébergé par la société <strong>o2switch</strong>, dont le siège social est situé : Chemin des Pardiaux, 63000 Clermont-Ferrand (Contact téléphonique ou e-mail : +33 4 44 44 60 40 ou support@o2switch.fr).
          </p>

          <h2 className="text-base sm:text-lg font-bold text-zinc-950 uppercase font-antonio border-b border-zinc-100 pb-2 tracking-wide">
            Directeur de publication
          </h2>
          <p>
            Le Directeur de la publication du Site est <strong>Vivien BOCQUELET</strong>.
          </p>

          <h2 className="text-base sm:text-lg font-bold text-zinc-950 uppercase font-antonio border-b border-zinc-100 pb-2 tracking-wide">
            Nous contacter
          </h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>Par téléphone : <strong>+33 6 34 72 55 13</strong></li>
            <li>Par e-mail : <strong>contact@spoolio.fr</strong></li>
            <li>Par courrier postal : <strong>40 rue du Hoccart, 59560 Comines</strong></li>
          </ul>

          <h2 className="text-base sm:text-lg font-bold text-zinc-950 uppercase font-antonio border-b border-zinc-100 pb-2 tracking-wide">
            Propriété intellectuelle
          </h2>
          <p>
            Tous les textes, marques, graphismes, logos, photographies, illustrations et images reproduits sur ce site sont protégés par le droit d'auteur. Toute reproduction, représentation, modification ou adaptation totale ou partielle de ces éléments, sans accord écrit préalable de l'éditeur du site, est interdite et constitutive de contrefaçon.
          </p>
        </div>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
