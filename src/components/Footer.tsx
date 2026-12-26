"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Mail, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";

interface FooterProps {
  className?: string;
  isDark?: boolean;
  variant?: "default" | "home-couleurs";
}

export default function Footer({
  className = "",
  isDark = false,
  variant = "default",
}: FooterProps) {
  const { t } = useTranslation();
  const [nlEmail, setNlEmail] = useState("");
  const [nlLoading, setNlLoading] = useState(false);
  const [nlSubmitted, setNlSubmitted] = useState(false);
  const [nlError, setNlError] = useState<string | null>(null);

  const handleFooterNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNlError(null);
    const cleanEmail = nlEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setNlError("Entre une adresse e-mail valide.");
      return;
    }
    setNlLoading(true);
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          tag: "newsletter",
          tags: ["newsletter", "footer"],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Une erreur est survenue.");
      }
      setNlSubmitted(true);
      setNlEmail("");
      try {
        localStorage.setItem("spoolio_newsletter_subscribed", "true");
      } catch {}
    } catch (err: unknown) {
      setNlError(err instanceof Error ? err.message : "Erreur d'inscription.");
    } finally {
      setNlLoading(false);
    }
  };

  const isHomeCouleurs = variant === "home-couleurs";
  const useDarkPalette = isDark || isHomeCouleurs;

  const bgCls = isHomeCouleurs
    ? "no-invert bg-[#0D0D0D] text-[#FFF8EC]"
    : isDark
      ? "no-invert bg-[#0D0D0D] border-t-2 border-[#FFF8EC]/20 text-[#FFF8EC]"
      : "bg-[#FFF8EC] border-t-2 border-[#0D0D0D] text-[#0D0D0D]";
  const borderCls = useDarkPalette ? "border-[#FFF8EC]/25" : "border-[#0D0D0D]";
  const titleCls = useDarkPalette ? "text-[#FFF8EC]" : "text-[#0D0D0D]";
  const linkCls = useDarkPalette
    ? "text-[#FFF8EC]/80 hover:text-[#FF5500]"
    : "text-[#0D0D0D]/80 hover:text-[#FF5500]";
  const legalLinkCls = useDarkPalette
    ? "text-[#FFF8EC]/70 hover:text-[#FFF8EC]"
    : "text-[#0D0D0D]/70 hover:text-[#0D0D0D]";
  const cardBgCls = useDarkPalette
    ? "bg-[#FFF8EC] border-2 border-[#FFF8EC]"
    : "bg-white border-2 border-[#0D0D0D]";
  const iconCls = useDarkPalette
    ? "text-[#FFF8EC] bg-[#0D0D0D] border-2 border-[#FFF8EC]/40 hover:bg-[#FF5500] hover:border-[#FF5500] hover:text-[#0D0D0D]"
    : "text-[#0D0D0D] bg-white border-2 border-[#0D0D0D] hover:bg-[#FF5500] hover:text-[#0D0D0D]";

  return (
    <footer
      data-footer-theme={isHomeCouleurs ? "home-couleurs" : undefined}
      className={`w-full pt-12 pb-8 text-xs relative z-10 ${bgCls} ${className} font-be-vietnam`}
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 space-y-10">
        {/* Upper Section: Brand Bio, Newsletter (-10%) & Social Networks */}
        <div
          className={`flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 pb-8 border-b-2 ${borderCls}`}
        >
          {/* Brand & Bio */}
          <div className="flex items-start gap-4 max-w-sm">
            <div className={`relative w-16 h-16 sm:w-20 sm:h-20 ${cardBgCls} shrink-0 overflow-hidden`}>
              <Image
                src="/images/vivien-avatar.png"
                alt="Vivien - Fondateur Spoolio"
                fill
                className="object-contain p-1"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <span className={`font-black ${titleCls} text-lg tracking-tight uppercase`}>
                  Spoolio
                </span>
                <span className="text-[10px] text-[#0D0D0D] font-black uppercase tracking-widest px-2 py-0.5 bg-[#FFD23F] border border-[#0D0D0D]">
                  {t("footer.brand_by")}
                </span>
              </div>
              <p
                className={`text-[11px] ${
                  useDarkPalette ? "text-[#FFF8EC]/75" : "text-[#0D0D0D]/75"
                } leading-relaxed font-medium`}
              >
                {t("footer.description")}
              </p>
            </div>
          </div>

          {/* Newsletter -10% Inline Input */}
          <div className="w-full lg:max-w-sm flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-[#FF5500] shrink-0" aria-hidden="true" />
              <span className={`text-xs font-black ${titleCls} uppercase tracking-wider`}>
                Newsletter · -10% à l&apos;inscription
              </span>
            </div>
            {nlSubmitted ? (
              <div className="flex items-center gap-2 px-3.5 py-3 border-2 border-[#0D0D0D] bg-[#FFD23F] text-[#0D0D0D] text-xs font-bold">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Inscription validée ! Ton code -10% arrive par e-mail.</span>
              </div>
            ) : (
              <form onSubmit={handleFooterNewsletterSubmit} noValidate className="flex flex-col gap-1.5">
                <div className="flex items-stretch gap-2">
                  <input
                    type="email"
                    required
                    value={nlEmail}
                    onChange={(e) => {
                      setNlEmail(e.target.value);
                      if (nlError) setNlError(null);
                    }}
                    placeholder="ton@email.fr"
                    aria-label="Ton adresse e-mail newsletter"
                    aria-invalid={nlError ? true : undefined}
                    className="nb-field flex-1 h-12 min-h-[48px] px-3.5 bg-white border-2 border-[#0D0D0D] text-[#0D0D0D] placeholder:text-[#0D0D0D]/50 text-base font-semibold"
                  />
                  <button
                    type="submit"
                    disabled={nlLoading}
                    className="h-12 px-4 bg-[#FF5500] hover:bg-[#FFD23F] disabled:opacity-50 text-[#0D0D0D] border-2 border-[#0D0D0D] text-xs font-black uppercase tracking-wider transition-colors inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {nlLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <>
                        <span>OK</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>
                {nlError && (
                  <p
                    role="alert"
                    className="text-xs font-black text-[#0D0D0D] bg-[#FFD23F] border-2 border-[#0D0D0D] px-2.5 py-1"
                  >
                    {nlError}
                  </p>
                )}
              </form>
            )}
          </div>

          {/* Social Networks Icons */}
          <div className="flex flex-col lg:items-end gap-3 shrink-0">
            <div className={`text-xs font-black ${titleCls} uppercase tracking-wider`}>
              {t("footer.join_adventure")}
            </div>

            <div className="flex items-center gap-3">
              <a
                href="https://www.instagram.com/spoolio.fr/"
                target="_blank"
                rel="noopener noreferrer"
                className={`w-10 h-10 ${iconCls} flex items-center justify-center transition-colors cursor-pointer`}
                title="Instagram"
                aria-label="Rejoins-nous sur Instagram"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.051.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
                </svg>
              </a>

              <a
                href="https://www.tiktok.com/@spoolio.fr"
                target="_blank"
                rel="noopener noreferrer"
                className={`w-10 h-10 ${iconCls} flex items-center justify-center transition-colors cursor-pointer`}
                title="TikTok"
                aria-label="Rejoins-nous sur TikTok"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12.525.02c1.31-.03 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.17-2.86-.74-3.94-1.74-.22-.21-.42-.45-.6-.7-.03 3.68-.01 7.35-.02 11.03-.09 1.58-.69 3.19-1.87 4.26-1.52 1.41-3.79 2.05-5.83 1.65-2.61-.43-4.83-2.58-5.23-5.22-.59-3.23 1.43-6.52 4.62-7.05.69-.13 1.4-.15 2.1-.06v4.08c-.76-.17-1.57-.04-2.22.38-.85.5-1.34 1.51-1.22 2.49.12 1.34 1.28 2.44 2.63 2.44 1.31.06 2.53-.94 2.65-2.24.03-3.41.01-6.83.02-10.24-.02-4.22-.01-8.43-.02-12.65z" />
                </svg>
              </a>

              <a
                href="https://www.facebook.com/spoolio.fr"
                target="_blank"
                rel="noopener noreferrer"
                className={`w-10 h-10 ${iconCls} flex items-center justify-center transition-colors cursor-pointer`}
                title="Facebook"
                aria-label="Rejoins-nous sur Facebook"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        {/* Structured 2-Column Navigation */}
        <div className={`grid grid-cols-2 gap-8 pb-8 border-b-2 ${borderCls}`}>
          {/* Column 1: Boutique */}
          <div className="space-y-3">
            <h4 className={`text-xs font-black ${titleCls} uppercase tracking-wider`}>
              Boutique
            </h4>
            <ul className="space-y-2 font-medium">
              <li>
                <Link href="/art-toys" className={`${linkCls} transition-colors`}>
                  Art Toys &amp; Curiosités
                </Link>
              </li>
              <li>
                <Link href="/tactile" className={`${linkCls} transition-colors`}>
                  Tactile &amp; Focus
                </Link>
              </li>
              <li>
                <Link href="/objets-deco" className={`${linkCls} transition-colors`}>
                  Objets &amp; Déco
                </Link>
              </li>
              <li>
                <Link href="/tabletop" className={`${linkCls} transition-colors`}>
                  Tabletop &amp; Jeux
                </Link>
              </li>
              <li>
                <Link href="/nouveautes" className={`${linkCls} transition-colors`}>
                  Nouveautés
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Spoolio */}
          <div className="space-y-3">
            <h4 className={`text-xs font-black ${titleCls} uppercase tracking-wider`}>
              Spoolio
            </h4>
            <ul className="space-y-2 font-medium">
              <li>
                <Link href="/a-propos" className={`${linkCls} transition-colors`}>
                  À propos
                </Link>
              </li>
              <li>
                <Link href="/inscription-newsletter-spoolio" className={`${linkCls} transition-colors`}>
                  Club Spoolio
                </Link>
              </li>
              <li>
                <Link href="/carte-cadeau" className={`${linkCls} transition-colors`}>
                  Carte cadeau
                </Link>
              </li>
              <li>
                <Link href="/faq" className={`${linkCls} transition-colors`}>
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/contact" className={`${linkCls} transition-colors`}>
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/pro" className={`${linkCls} transition-colors`}>
                  Espace Pro
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar: Copyright, Legal Links & Location */}
        <div
          className={`flex flex-col sm:flex-row flex-wrap items-center justify-between gap-3 text-[11px] ${
            useDarkPalette ? "text-[#FFF8EC]/75" : "text-[#0D0D0D]/75"
          } font-medium`}
        >
          <div>
            &copy; {new Date().getFullYear()} Spoolio. {t("footer.rights")}
          </div>
          <nav aria-label="Liens légaux" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <Link href="/mentions-legales" className={`${legalLinkCls} transition-colors`}>
              Mentions légales
            </Link>
            <Link href="/cgv" className={`${legalLinkCls} transition-colors`}>
              CGV
            </Link>
            <Link href="/cookies" className={`${legalLinkCls} transition-colors`}>
              Cookies
            </Link>
            <Link href="/retours" className={`${legalLinkCls} transition-colors`}>
              Retours
            </Link>
            {/* Masqué temporairement tant qu'aucun produit 18+ n'est en ligne */}
            {/* <Link href="/pas-devant-mamie" className={`${legalLinkCls} transition-colors`}>
              Pas devant Mamie (18+)
            </Link> */}
          </nav>
          <div>Fabrication d&apos;art et créations à Comines (59)</div>
        </div>
      </div>
    </footer>
  );
}
