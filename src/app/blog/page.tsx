import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

import { createPageMetadata } from "@/lib/seoMetadata";

export const revalidate = 3600;

export const metadata: Metadata = createPageMetadata({
  title: "Blog et Coulisses de l'Atelier 3D | Spoolio",
  description: "Découvrez les coulisses de l'atelier Spoolio, nos guides pratiques sur les fidgets et les secrets de l'impression 3D en France.",
  canonicalPath: "/blog",
});

function decodeHtml(str: string): string {
  if (!str) return "";
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#039;/g, "'")
    .replace(/&rsquo;/g, "’")
    .replace(/&lsquo;/g, "‘")
    .replace(/&rdquo;/g, "”")
    .replace(/&ldquo;/g, "“")
    .replace(/&nbsp;/g, " ");
}

export default async function BlogPage() {
  // Load blog posts from database sorted by publication date
  const posts = await prisma.blogPost.findMany({
    where: {
      status: "publish",
    },
    orderBy: {
      date: "desc",
    },
  });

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
            <span className="text-[#0D0D0D]">Blog</span>
          </nav>

          <h1 className="font-be-vietnam font-black uppercase text-3xl sm:text-5xl lg:text-6xl leading-[0.95] tracking-[-0.03em] text-[#0D0D0D]">
            L&apos;Atelier Spoolio
          </h1>
          <p className="mt-3 text-sm sm:text-base font-bold text-[#0D0D0D] max-w-2xl">
            Retrouve ici les aventures de notre atelier d&apos;impression 3D : astuces fidgets, coulisses de fabrication avec Berthe et Claudine, et guides d&apos;idées cadeaux.
          </p>
        </div>
      </section>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-12 pt-10 pb-16">
        {posts.length === 0 ? (
          <div className="py-24 text-center text-sm font-bold text-[#0D0D0D]/70">
            Aucun article de blog n&apos;est actuellement publié.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {posts.map((post) => {
              const cleanTitle = decodeHtml(post.title);
              const rawExcerpt = post.excerpt || post.content.substring(0, 150) + "...";
              const cleanExcerpt = decodeHtml(rawExcerpt.replace(/<[^>]*>/g, ""));

              return (
                <article
                  key={post.id}
                  className="bg-white border-2 border-[#0D0D0D] overflow-hidden flex flex-col group"
                >
                  <Link href={`/blog/${post.slug}`} className="relative block aspect-[1.7/1] bg-[#FFF8EC] border-b-2 border-[#0D0D0D] overflow-hidden">
                    {post.featuredImageUrl ? (
                      <Image
                        src={post.featuredImageUrl}
                        alt={cleanTitle}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105 no-invert"
                      />
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-400 bg-zinc-50 select-none">
                        <span className="text-4xl">🤖</span>
                        <span className="text-[10px] uppercase font-bold tracking-widest text-zinc-500 mt-2 font-sans">Spoolio 3D</span>
                      </div>
                    )}
                  </Link>

                  {/* Body Content */}
                  <div className="p-6 flex flex-col flex-1 gap-3 font-sans">
                    <span className="text-[10px] text-[#ff4f00] font-black uppercase tracking-wider block">
                      {new Date(post.date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}
                    </span>
                    
                    <h2 className="text-base font-extrabold text-zinc-900 leading-snug group-hover:text-[#ff4f00] transition-colors line-clamp-2">
                      <Link href={`/blog/${post.slug}`}>
                        {cleanTitle}
                      </Link>
                    </h2>
                    
                    <p className="text-xs text-zinc-500 leading-relaxed line-clamp-3">
                      {cleanExcerpt}
                    </p>

                    <Link
                      href={`/blog/${post.slug}`}
                      className="mt-auto pt-4 text-xs font-bold text-zinc-900 group-hover:text-[#ff4f00] transition-colors flex items-center gap-1.5 self-start select-none"
                    >
                      <span>Lire l'article</span>
                      <span>&rarr;</span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <Footer variant="home-couleurs" />
    </div>
  );
}
