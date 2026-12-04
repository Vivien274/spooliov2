import type { Metadata } from "next";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import JeuxDeSocieteClient from "./JeuxDeSocieteClient";
import { getPageSeoMetadata } from "@/lib/seoPages";
import { prisma } from "@/lib/prisma";
import { fetchProjectedProductImagesMap } from "@/lib/serverProducts";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  return getPageSeoMetadata("jeux-de-societe");
}

export default async function JeuxDeSocietePage() {
  // Fetch STRICTLY products with the "jeuxsociete" tag or category
  let gameProducts: any[] = [];
  try {
    gameProducts = await prisma.product.findMany({
      where: {
        status: "publish",
        OR: [
          {
            categories: {
              some: {
                name: {
                  contains: "jeuxsociete",
                  mode: "insensitive",
                },
              },
            },
          },
          {
            attributes: {
              contains: "jeuxsociete",
              mode: "insensitive",
            },
          },
        ],
      },
      include: {
        categories: true,
      },
      orderBy: {
        id: "desc",
      },
    });
    if (gameProducts.length > 0) {
      const imagesMap = await fetchProjectedProductImagesMap(gameProducts.map((p) => p.id));
      gameProducts = gameProducts.map((p) => ({
        ...p,
        images: imagesMap.get(p.id) || [],
      }));
    }
  } catch (e) {
    console.error("Error fetching board game accessories:", e);
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": "https://www.spoolio.fr/jeux-de-societe#webpage",
        "url": "https://www.spoolio.fr/jeux-de-societe",
        "name": "Jeux de Société & App Enjeu 🎲 | Accessoires 3D & Soirées Jeux Spoolio",
        "description": "Boostez vos soirées jeux de société avec nos accessoires 3D (tours à dés, pinces à cartes, compteurs) et découvrez Enjeu, l'application compagnon gratuite de calcul de score et paris amicaux.",
        "publisher": {
          "@type": "Organization",
          "name": "Spoolio",
          "url": "https://www.spoolio.fr"
        }
      },
      {
        "@type": "SoftwareApplication",
        "name": "Enjeu",
        "operatingSystem": "Android",
        "applicationCategory": "GameApplication",
        "offers": {
          "@type": "Offer",
          "price": "0",
          "priceCurrency": "EUR"
        },
        "description": "L'application compagnon 100% gratuite et sans pub pour les jeux de société : calculs de scores simplifiés, statistiques individuelles et paris amicaux."
      }
    ]
  };

  return (
    <div className="min-h-screen bg-[#f9f9fb] text-zinc-900 flex flex-col selection:bg-[#ff4f00] selection:text-white font-sans overflow-x-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Header />
      <main className="flex-1 w-full pt-28 sm:pt-36 lg:pt-40 pb-16">
        <JeuxDeSocieteClient initialProducts={gameProducts} />
      </main>
      <Footer />
    </div>
  );
}
