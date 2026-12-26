import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Inscription Newsletter | Spoolio",
  description:
    "Inscris-toi à la newsletter Spoolio pour recevoir nos codes promos, découvrir nos nouveaux objets 3D en avant-première et suivre nos aventures !",
};

export default function NewsletterPage() {
  return (
    <div className="min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col justify-between selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      <Header variant="home-light" />

      <section className="w-full bg-[#FF5500] border-b-2 border-[#0D0D0D] pt-24 sm:pt-28 pb-8 sm:pb-10">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black uppercase tracking-[-0.03em] leading-[0.95] text-[#0D0D0D]">
            -10 % sur ta première commande
          </h1>
          <p className="mt-3 text-sm sm:text-base font-bold text-[#0D0D0D] max-w-xl">
            Laisse ton e-mail pour recevoir ton code immédiatement et être prévenu des prochains drops.
          </p>
        </div>
      </section>

      <main className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-12 sm:py-16 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
        <div className="lg:col-span-6 space-y-6">
          <form
            action="https://spoolio.us15.list-manage.com/subscribe/post?u=ac0c921fbe515914135ceab3c&amp;id=bcabd4b111&amp;f_id=001a85e0f0"
            method="post"
            id="mc-embedded-subscribe-form"
            name="mc-embedded-subscribe-form"
            className="space-y-5"
            target="_blank"
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="mce-EMAIL"
                className="font-be-vietnam font-black uppercase text-xs tracking-[0.06em] text-[#0D0D0D]"
              >
                Ton e-mail
              </label>
              <input
                type="email"
                name="EMAIL"
                id="mce-EMAIL"
                required
                placeholder="ton@email.fr"
                className="nb-field w-full h-12 min-h-[48px] px-3.5 bg-white border-2 border-[#0D0D0D] text-base font-semibold text-[#0D0D0D] placeholder:text-[#0D0D0D]/50"
              />
            </div>

            <div className="p-4 bg-white border-2 border-[#0D0D0D] space-y-2">
              <label className="flex items-start gap-3 cursor-pointer text-xs sm:text-sm font-semibold text-[#0D0D0D] leading-relaxed">
                <input
                  type="checkbox"
                  id="gdpr_85218"
                  name="gdpr[85218]"
                  className="mt-1 w-4 h-4 accent-[#0D0D0D] cursor-pointer shrink-0"
                  value="Y"
                  required
                />
                <span>
                  J&apos;accepte de recevoir les e-mails d&apos;informations et offres commerciales de Spoolio.
                </span>
              </label>
              <p className="text-xs font-medium text-[#0D0D0D]/70 pl-7">
                Tu peux te désabonner à tout moment via le lien en bas de chaque e-mail.
              </p>
            </div>

            <p className="text-xs font-medium text-[#0D0D0D]/70 leading-relaxed">
              Nous utilisons Mailchimp pour l&apos;envoi de la newsletter. En validant, tes informations sont traitées conformément à leurs conditions.
            </p>

            <button
              type="submit"
              name="subscribe"
              id="mc-embedded-subscribe"
              className="no-invert w-full sm:w-auto sm:min-w-[240px] h-12 px-8 bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] border-2 border-[#0D0D0D] font-black uppercase tracking-[0.05em] text-sm cursor-pointer transition-colors"
              style={{ color: "#FFF8EC" }}
            >
              M&apos;inscrire
            </button>
          </form>
        </div>

        <div className="lg:col-span-6 space-y-5 bg-white border-2 border-[#0D0D0D] p-6 sm:p-8">
          <h2 className="text-xl sm:text-2xl font-black uppercase tracking-[-0.02em] text-[#0D0D0D]">
            Pourquoi rejoindre le Club Spoolio ?
          </h2>
          <ul className="space-y-3 text-sm font-semibold text-[#0D0D0D] leading-relaxed">
            <li className="pb-3 border-b border-[#0D0D0D]/20">
              Code de réduction immédiat de -10 % valable sur toute la boutique.
            </li>
            <li className="pb-3 border-b border-[#0D0D0D]/20">
              Avant-premières des nouveaux objets 3D et des drops en petite série.
            </li>
            <li className="pb-3 border-b border-[#0D0D0D]/20">
              Idées cadeaux et coulisses de notre atelier à Comines.
            </li>
            <li>Zéro spam, désinscription en un clic.</li>
          </ul>
        </div>
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
