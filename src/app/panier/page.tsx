import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PanierClient from "./PanierClient";

export const metadata = {
  title: "Mon Panier - Spoolio V2",
  description:
    "Finalisez vos achats et soutenez l'Atelier Spoolio de fabrication locale de fidgets 3D écoresponsables.",
};

export default function CartPage() {
  return (
    <div className="relative min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col items-center selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      <Header variant="home-light" />

      <main className="flex-1 w-full max-w-[1440px] px-5 sm:px-8 lg:px-12 pt-28 sm:pt-32 pb-16 relative z-10">
        <div className="border-b-2 border-[#0D0D0D] pb-4 mb-8">
          <h1 className="font-be-vietnam font-black uppercase text-2xl sm:text-3xl tracking-[-0.025em] text-[#0D0D0D]">
            Mon panier
          </h1>
        </div>
        <PanierClient />
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
