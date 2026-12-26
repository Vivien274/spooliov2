import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PanierClient from "./PanierClient";

export const metadata = {
  title: "Mon panier - Spoolio",
  description:
    "Finalise ta commande chez Spoolio : objets pop et fidgets 3D imprimés à Comines, dans le Nord.",
};

export default function CartPage() {
  return (
    <div className="relative min-h-screen bg-[#FFF8EC] text-[#0D0D0D] font-be-vietnam flex flex-col items-center selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
      <Header variant="home-light" />

      <main className="flex-1 w-full max-w-[1440px] px-5 sm:px-8 lg:px-12 pt-24 sm:pt-28 pb-16 relative z-10">
        <PanierClient />
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
