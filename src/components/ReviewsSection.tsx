"use client";

import { useState } from "react";
import { ArrowUpRight, X } from "lucide-react";

interface Review {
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

interface ReviewsSectionProps {
  displayReviews: Review[];
}

function truncateReview(comment: string, maxLength = 120): string {
  const clean = (comment || "").trim();
  if (clean.length <= maxLength) return clean;
  const cut = clean.slice(0, maxLength);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > maxLength * 0.7 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

export default function ReviewsSection({ displayReviews }: ReviewsSectionProps) {
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);

  if (!displayReviews || displayReviews.length === 0) return null;

  return (
    <>
      <section
        aria-labelledby="home-reviews-title"
        className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 font-be-vietnam"
      >
        <div className="mb-8 sm:mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-[#FF5500] block mb-2">
              AVIS VÉRIFIÉS · 4,9/5
            </span>
            <h2
              id="home-reviews-title"
              className="text-3xl sm:text-4xl lg:text-[42px] font-black tracking-[-0.03em] text-[#0D0D0D] leading-tight"
            >
              Ce qu&apos;ils en pensent.
            </h2>
          </div>

          <a
            href="https://g.page/r/CZEMl8MXwp-kEBM/review"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0D0D0D] hover:text-[#FF5500] transition-colors shrink-0"
          >
            <span>Voir tous les avis</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>

        <div className="flex md:grid md:grid-cols-3 gap-4 sm:gap-5 overflow-x-auto md:overflow-visible snap-x snap-mandatory md:snap-none pb-2 md:pb-0 -mx-4 px-4 sm:-mx-6 sm:px-6 md:mx-0 md:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {displayReviews.slice(0, 3).map((rev, idx) => {
            const stampColors = ["#FF5500", "#2F3CD9", "#0F8A43"];
            const stampColor = stampColors[idx % stampColors.length];
            const ratingVal = Math.max(1, Math.min(5, rev.rating || 5));

            return (
              <button
                key={rev.id || idx}
                type="button"
                onClick={() => setSelectedReview(rev)}
                className="relative shrink-0 w-[64vw] max-w-[260px] md:w-auto md:max-w-none snap-start text-left bg-[#FAF9F6] border border-[#E4E4E0] hover:border-[#0D0D0D] rounded-xl p-6 flex flex-col justify-between gap-6 transition-colors duration-200 cursor-pointer"
              >
                {/* Tampon typographique d'atelier */}
                <div className="flex items-center justify-end w-full">
                  <span
                    className="inline-block font-mono text-[10px] font-bold uppercase tracking-[0.12em] px-2 py-0.5 rounded border -rotate-2 select-none"
                    style={{ color: stampColor, borderColor: `${stampColor}55` }}
                  >
                    VÉRIFIÉ · {ratingVal}/5
                  </span>
                </div>

                <p className="font-be-vietnam font-medium text-base sm:text-[17px] text-[#0D0D0D] leading-snug">
                  &laquo;&nbsp;{truncateReview(rev.comment)}&nbsp;&raquo;
                </p>

                <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#E4E4E0] w-full">
                  <span className="font-be-vietnam font-semibold text-xs text-zinc-600 truncate">
                    {rev.customerName}
                  </span>
                  <span
                    className="text-xs tracking-widest text-[#FF5500] shrink-0"
                    aria-label={`${ratingVal} sur 5`}
                  >
                    {"★".repeat(ratingVal)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {selectedReview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => setSelectedReview(null)}
        >
          <div
            className="relative w-full max-w-lg rounded-xl p-6 sm:p-8 bg-white text-[#0D0D0D] border border-[#E4E4E0] font-be-vietnam space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedReview(null)}
              aria-label="Fermer l'avis"
              className="absolute top-4 right-4 p-2 rounded-lg text-zinc-500 hover:text-[#0D0D0D] hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <p className="text-base sm:text-lg font-medium text-[#0D0D0D] leading-relaxed pr-6">
              &laquo;&nbsp;{selectedReview.comment}&nbsp;&raquo;
            </p>

            <div className="flex items-center justify-between pt-4 border-t border-[#E4E4E0]">
              <span className="text-sm font-bold text-[#0D0D0D]">
                {selectedReview.customerName}
              </span>
              <span className="text-sm tracking-widest text-[#FF5500]">
                {"★".repeat(Math.max(1, Math.min(5, selectedReview.rating || 5)))}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
