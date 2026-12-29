import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import SpoolioProductGrid from "@/components/SpoolioProductGrid";
import HomeTabbedProductGrid from "@/components/HomeTabbedProductGrid";
import HomeSelectionGrid from "@/components/HomeSelectionGrid";
import HomeManifestoPoints from "@/components/HomeManifestoPoints";
import HomeNewsletterBanner from "@/components/HomeNewsletterBanner";
import HomeNewsletterCompact from "@/components/HomeNewsletterCompact";
import HeroVariantSwitch from "@/components/HeroVariantSwitch";
import HeroCouleurs from "@/components/HeroCouleurs";
import HomeCouleursBlocks from "@/components/HomeCouleursBlocks";
import HomeCategoryPortals from "@/components/HomeCategoryPortals";
import ChristmasGiftFinderBanner from "@/components/ChristmasGiftFinderBanner";
import { HOME_SECTIONS } from "@/lib/homeSectionsConfig";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ReviewsSection from "@/components/ReviewsSection";
import LatestDropBanner from "@/components/LatestDropBanner";
import { getFeaturedDrop } from "@/lib/serverDrops";
import SpotlightMarqueeBanner from "@/components/SpotlightMarqueeBanner";
import BoutiqueCTAButton from "@/components/BoutiqueCTAButton";
import ThemeRibbon from "@/components/ThemeRibbon";
import HomeTimelineSection from "@/components/HomeTimelineSection";
import { Sparkles, Keyboard, Shapes, Gift, BookOpen } from "lucide-react";
import { prisma } from "@/lib/prisma";
import fs from "fs";
import path from "path";
import { getPageSeoMetadata } from "@/lib/seoPages";
import { getPublishedProducts } from "@/lib/serverProducts";
import {
  DEFAULT_HERO_MANIFESTE,
  HeroManifesteConfig,
  normalizeHeroManifesteConfig,
} from "@/lib/heroManifesteConfig";
import { getHeroCouleursConfigAsync } from "@/lib/heroCouleursImages";
import { getHomeSelectionConfigAsync } from "@/lib/homeSelectionConfig";

export const revalidate = 3600;

/**
 * Interrupteur pour basculer entre la nouvelle home couleurs (true)
 * et la home actuelle (false) sans rien supprimer.
 */
const NEW_HOME = true;

export async function generateMetadata(): Promise<Metadata> {
  return getPageSeoMetadata("home");
}

const DEFAULT_HERO = {
  title: "DES OBJETS QU'ON A ENVIE DE TOUCHER.",
  subtitle: "Art toys, objets tactiles et curiosités fabriqués en petites séries dans notre atelier de Comines.",
  buttonText: "DÉCOUVRIR LE CATALOGUE",
  buttonLink: "/boutique",
  imageUrl: "/images/clicker_gallery_2.jpg",
  imagePosition: "center center"
};

export interface PrinterItem {
  id?: number;
  name: string;
  status: "Active" | "En veille" | "En panne";
}

export interface ReviewItem {
  id: number;
  customerName: string;
  rating: number;
  comment: string;
  createdAt?: string;
  product?: {
    name: string;
    slug: string;
  } | null;
}

// Fallback Google reviews
const DEFAULT_REVIEWS: ReviewItem[] = [
  {
    id: 1,
    customerName: "Camille R.",
    rating: 5,
    comment: "La boîte magique est incroyable ! Reçue rapidement avec un petit mot hyper sympa. La finition de l'impression 3D est au top.",
    createdAt: "Il y a 3 jours",
    product: {
      slug: "boite-magique-anti-lendemain",
      name: "La Boîte Magique",
    },
  },
  {
    id: 2,
    customerName: "Julien M.",
    rating: 5,
    comment: "Le dragon articulé a fait sensation pour l'anniversaire de mon neveu. Matière bio au top, on adore la démarche écoresponsable !",
    createdAt: "Il y a 1 semaine",
    product: {
      slug: "dragon-articyle-flexi",
      name: "Dragon Articulé Flexi",
    },
  },
  {
    id: 3,
    customerName: "Sophie L.",
    rating: 5,
    comment: "Commande retirée en Click & Collect à Comines. Accueil très chaleureux, et le fidget clavier est parfait pour le bureau.",
    createdAt: "Il y a 2 semaines",
    product: {
      slug: "fidget-key-clicker",
      name: "Key Clicker Fidget",
    },
  },
];

// Helper deterministic seeded selector for active product names
function getSeededProduct(products: string[], seed: number) {
  if (!products || products.length === 0) return "Objet sensoriel 3D";
  const index = Math.abs(seed) % products.length;
  return products[index];
}

export default async function HomePage() {
  let hero: any = null;
  let manifesteConfig: HeroManifesteConfig = DEFAULT_HERO_MANIFESTE;
  try {
    const page = (await Promise.race([
      prisma.page.findUnique({
        where: { slug: "config-hero" },
      }),
      new Promise<null>((_, reject) => setTimeout(() => reject(new Error("Hero DB Timeout")), 2000)),
    ])) as any;

    if (page) {
      const config = JSON.parse(page.content);
      hero = { ...DEFAULT_HERO, ...config };
      manifesteConfig = normalizeHeroManifesteConfig(config.manifeste);
    }
  } catch (e) {
    // Silent fallback
  }

  // Fetch real reviews from DB or fallback
  let displayReviews: ReviewItem[] = DEFAULT_REVIEWS;
  try {
    const dbReviews = (await Promise.race([
      prisma.review.findMany({
        take: 15,
        orderBy: { createdAt: "desc" },
      }),
      new Promise<null>((_, reject) => setTimeout(() => reject(new Error("Reviews DB Timeout")), 2000))
    ])) as any[];

    if (dbReviews && dbReviews.length > 0) {
      displayReviews = dbReviews.map((r) => ({
        id: r.id,
        customerName: r.customerName,
        rating: r.rating,
        comment: r.comment,
        createdAt: r.createdAt ? new Date(r.createdAt).toLocaleDateString() : undefined,
        product: null,
      }));
    }
  } catch (err) {
    // Silent fallback to DEFAULT_REVIEWS
  }

  // Fetch real printers from DB
  let dbPrinters: PrinterItem[] = [
    { name: "Berthe", status: "Active" },
    { name: "Philomène", status: "Active" },
    { name: "Ursule", status: "Active" },
    { name: "Godelaine", status: "Active" },
    { name: "Claudine", status: "En veille" },
  ];

  try {
    const fetched = (await Promise.race([
      prisma.printer.findMany({
        orderBy: { name: "asc" },
      }),
      new Promise<null>((_, reject) => setTimeout(() => reject(new Error("Printers DB Timeout")), 2000))
    ])) as any[];
    if (fetched && fetched.length > 0) {
      dbPrinters = fetched.map((p) => ({
        id: p.id,
        name: p.name,
        status: p.status as any,
      }));
    }
  } catch (e) {
    // Silent fallback
  }

  // Fetch active WooCommerce catalog product names for printer tasks
  let activeProducts: string[] = [
    "La Boîte Magique",
    "Dragon Articulé Flexi",
    "Key Clicker Fidget",
    "Porte-Clé Mini Piston",
    "Grenouille Articulée",
  ];

  try {
    const dbProducts = (await Promise.race([
      prisma.product.findMany({
        where: { status: "publish" },
        select: { name: true },
        take: 20,
      }),
      new Promise<null>((_, reject) => setTimeout(() => reject(new Error("Products DB Timeout")), 2000))
    ])) as any[];
    if (dbProducts && dbProducts.length > 0) {
      activeProducts = dbProducts.map((p) => p.name).filter(Boolean);
    }
  } catch (e) {
    // Silent fallback
  }

  let recentBlogPosts: any[] = [];
  try {
    const dbBlogPosts = (await Promise.race([
      prisma.blogPost.findMany({
        where: { status: "publish" },
        select: {
          id: true,
          title: true,
          slug: true,
          excerpt: true,
          featuredImageUrl: true,
          date: true,
        },
        orderBy: { date: "desc" },
        take: 4,
      }),
      new Promise<null>((_, reject) => setTimeout(() => reject(new Error("Blog DB Timeout")), 2000)),
    ])) as any[];
    if (dbBlogPosts && dbBlogPosts.length > 0) {
      recentBlogPosts = dbBlogPosts;
    }
  } catch (e) {
    // Silent fallback
  }

  let featuredDrop = null;
  try {
    featuredDrop = await getFeaturedDrop();
  } catch (e) {
    // Silent fallback
  }

  let initialProducts: any[] = [];
  try {
    const rawProducts = await getPublishedProducts();
    initialProducts = rawProducts.map((p) => ({
      id: p.id,
      name: p.name,
      nameEn: p.nameEn || p.name_en || null,
      slug: p.slug,
      permalink: p.permalink,
      price: p.price,
      short_description: p.short_description || "",
      regular_price: p.regular_price,
      sale_price: p.sale_price,
      on_sale: p.on_sale,
      productType: p.productType,
      categories: p.categories,
      images: (p.images || []).slice(0, 2),
      badge: p.badge,
      showOnHome: Boolean((p.attributes as any)?.showOnHome),
      homeOrder: typeof (p.attributes as any)?.homeOrder === "number" ? (p.attributes as any).homeOrder : null,
      stock: p.stock,
      status: p.status,
      date_created: p.date_created,
      tags: p.tags,
      attributes: p.attributes
        ? {
            badge: (p.attributes as any)?.badge,
            uniquePieceData: (p.attributes as any)?.uniquePieceData,
          }
        : undefined,
    }));
  } catch (e) {
    // Silent fallback
  }

  const [
    { images: heroCouleursImages, bgColors: heroCouleursBgColors },
    homeSelectionConfig,
    freshHomeFlags,
  ] = await Promise.all([
    getHeroCouleursConfigAsync(),
    getHomeSelectionConfigAsync(),
    Promise.race([
      prisma.product.findMany({
        where: { status: "publish" },
        select: { id: true, attributes: true },
      }),
      new Promise<null>((_, reject) =>
        setTimeout(() => reject(new Error("HomeFlags DB Timeout")), 2500)
      ),
    ]).catch(() => null),
  ]);

  // Overlay frais des indicateurs showOnHome / homeOrder directement depuis la base
  // pour éviter tout cache mémoire périmé entre instances Vercel lors de revalidatePath("/").
  if (Array.isArray(freshHomeFlags) && freshHomeFlags.length > 0 && initialProducts.length > 0) {
    const flagMap = new Map<number, { showOnHome: boolean; homeOrder: number | null }>();
    for (const row of freshHomeFlags) {
      let showOnHome = false;
      let homeOrder: number | null = null;
      if (row.attributes) {
        try {
          const parsed =
            typeof row.attributes === "string" ? JSON.parse(row.attributes) : row.attributes;
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            showOnHome = Boolean(parsed.showOnHome);
            homeOrder = typeof parsed.homeOrder === "number" ? parsed.homeOrder : null;
          }
        } catch {}
      }
      flagMap.set(row.id, { showOnHome, homeOrder });
    }
    initialProducts = initialProducts.map((p) => {
      const fresh = flagMap.get(p.id);
      return fresh ? { ...p, showOnHome: fresh.showOnHome, homeOrder: fresh.homeOrder } : p;
    });
  }

  if (NEW_HOME) {
    return (
      <div className="relative min-h-screen bg-[#FF5500] text-[#0D0D0D] font-be-vietnam flex flex-col items-center selection:bg-[#0D0D0D] selection:text-[#FFF8EC] overflow-x-clip">
        <HeroCouleurs images={heroCouleursImages} bgColors={heroCouleursBgColors} />
        <HomeCouleursBlocks
          featuredDrop={featuredDrop}
          products={initialProducts}
          reviews={displayReviews}
          selectionConfig={homeSelectionConfig}
        />
        <Footer variant="home-couleurs" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen bg-white text-[#0D0D0D] font-be-vietnam flex flex-col items-center selection:bg-[#FF5500] selection:text-white overflow-x-hidden">
      {/* 1. Hero (HeroManifeste) + bandeau défilant */}
      <HeroVariantSwitch classicHeroProps={hero as any} manifesteConfig={manifesteConfig} />

      <div className="w-full flex flex-col items-center gap-16 sm:gap-24 py-16 sm:py-24">
        {/* 2. Bloc Drop (OVERSIZED — branché sur l'état réel du moteur de drops) */}
        {HOME_SECTIONS.drop && featuredDrop && <LatestDropBanner drop={featuredDrop} />}

        {/* 3. La sélection (uniquement produits cochés "Afficher sur l'accueil", max 8) */}
        {HOME_SECTIONS.selection && (
          <div id="home-selection" className="w-full scroll-mt-24">
            <HomeSelectionGrid products={initialProducts} />
          </div>
        )}

        {/* 4. Les 4 univers */}
        {HOME_SECTIONS.universes && <HomeCategoryPortals limit={4} />}

        {/* 5. Manifeste en 4 points */}
        {HOME_SECTIONS.manifesto && <HomeManifestoPoints />}

        {/* 6. Avis clients */}
        {HOME_SECTIONS.reviews && <ReviewsSection displayReviews={displayReviews} />}

        {/* 7. Newsletter compacte sur une ligne */}
        {HOME_SECTIONS.newsletterCompact && <HomeNewsletterCompact />}

        {/* --- Sections masquées par config (code conservé, réactivables dans src/lib/homeSectionsConfig.ts) --- */}
        {HOME_SECTIONS.christmasGiftFinder && <ChristmasGiftFinderBanner />}

        {HOME_SECTIONS.tabbedCatalog && (
          <section className="w-full max-w-[1200px] px-4 relative z-10 flex flex-col gap-10">
            <HomeTabbedProductGrid initialProducts={initialProducts} />
          </section>
        )}

        {HOME_SECTIONS.newsletterFull && <HomeNewsletterBanner />}

        {HOME_SECTIONS.plaTimeline && <HomeTimelineSection />}

        {HOME_SECTIONS.spotlightMarquee && (
          <section className="w-full max-w-[1200px] px-4 relative z-10">
            <SpotlightMarqueeBanner />
          </section>
        )}

        {HOME_SECTIONS.blog && (
          <section className="w-full max-w-[1200px] px-4 relative z-10">
            <div className="rounded-xl bg-[#FAF9F6] border border-[#E4E4E0] p-6 flex flex-col justify-between gap-5 font-be-vietnam">
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between border-b border-[#E4E4E0] pb-3">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#FF5500]" />
                    <h4 className="text-base font-extrabold text-[#0D0D0D] tracking-tight uppercase">
                      Spoolio · Le blog
                    </h4>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-[#FF5500] px-2 py-0.5 rounded border border-[#E4E4E0] bg-white">
                    Derniers Articles
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {recentBlogPosts.length === 0 ? (
                    <p className="text-xs text-zinc-400 italic py-4 text-center md:col-span-3">
                      Aucun article disponible pour le moment.
                    </p>
                  ) : (
                    recentBlogPosts.map((post) => (
                      <Link
                        key={post.id}
                        href={`/blog/${post.slug}`}
                        className="group flex gap-3 items-center p-2.5 rounded-xl bg-white hover:border-[#0D0D0D] border border-[#E4E4E0] transition-colors"
                      >
                        {post.featuredImageUrl ? (
                          <div className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-zinc-100 border border-[#E4E4E0]">
                            <Image
                              src={post.featuredImageUrl}
                              alt={post.title}
                              fill
                              sizes="48px"
                              className="object-cover no-invert"
                            />
                          </div>
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-zinc-100 flex items-center justify-center shrink-0 border border-[#E4E4E0] text-zinc-400">
                            <BookOpen className="w-5 h-5" />
                          </div>
                        )}
                        <div className="flex flex-col min-w-0 space-y-0.5">
                          <span className="text-[10px] font-mono text-[#FF5500] font-bold uppercase tracking-wider">
                            {new Date(post.date).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
                          </span>
                          <h5 className="text-xs font-bold text-[#0D0D0D] group-hover:text-[#FF5500] transition-colors line-clamp-2 leading-tight">
                            {post.title}
                          </h5>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </div>

              <Link
                href="/blog"
                className="no-invert w-full sm:w-fit py-3 px-6 rounded-xl bg-[#0D0D0D] hover:bg-[#FF5500] text-white font-bold text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-2"
              >
                <span>Voir le blog</span>
                <span>&rarr;</span>
              </Link>
            </div>
          </section>
        )}
      </div>

      {/* 8. Footer */}
      <Footer />
    </div>
  );
}
