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
        className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 font-be-vietnam"
      >
        <div className="mb-8 sm:mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-black uppercase tracking-[0.12em] text-[#FF5500] block mb-2">
              AVIS VÉRIFIÉS · 4,9/5 SUR GOOGLE
            </span>
            <h2
              id="home-reviews-title"
              className="text-3xl sm:text-4xl lg:text-[42px] font-black uppercase tracking-[-0.03em] text-[#0D0D0D] leading-tight"
            >
              Ce qu&apos;ils en pensent.
            </h2>
          </div>

          <a
            href="https://g.page/r/CZEMl8MXwp-kEBM/review"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-black uppercase text-[#0D0D0D] hover:text-[#FF5500] transition-colors shrink-0"
          >
            <span>Voir tous les avis</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>

        <div className="flex md:grid md:grid-cols-3 gap-4 sm:gap-5 overflow-x-auto md:overflow-visible snap-x snap-mandatory md:snap-none pb-2 md:pb-0 -mx-5 px-5 sm:-mx-8 sm:px-8 md:mx-0 md:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {displayReviews.slice(0, 3).map((rev, idx) => {
            const ratingVal = Math.max(1, Math.min(5, rev.rating || 5));

            return (
              <button
                key={rev.id || idx}
                type="button"
                onClick={() => setSelectedReview(rev)}
                className="relative shrink-0 w-[72vw] max-w-[280px] md:w-auto md:max-w-none snap-start text-left bg-white border-2 border-[#0D0D0D] hover:bg-[#FFD23F] p-6 flex flex-col justify-between gap-6 transition-colors duration-150 cursor-pointer"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="inline-block text-[10px] font-black uppercase tracking-[0.1em] px-2 py-0.5 bg-[#FFF8EC] border-2 border-[#0D0D0D] text-[#0D0D0D]">
                    VÉRIFIÉ · {ratingVal}/5
                  </span>
                </div>

                <p className="font-be-vietnam font-semibold text-base text-[#0D0D0D] leading-snug">
                  &laquo;&nbsp;{truncateReview(rev.comment)}&nbsp;&raquo;
                </p>

                <div className="flex items-center justify-between gap-3 pt-4 border-t-2 border-[#0D0D0D] w-full">
                  <span className="font-be-vietnam font-black uppercase text-xs text-[#0D0D0D] truncate">
                    {rev.customerName}
                  </span>
                  <span
                    className="text-xs font-black text-[#0D0D0D] shrink-0"
                    aria-label={`${ratingVal} sur 5`}
                  >
                    {ratingVal}/5
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {selectedReview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D0D0D]/75"
          onClick={() => setSelectedReview(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="relative w-full max-w-lg p-6 sm:p-8 bg-[#FFF8EC] text-[#0D0D0D] border-2 border-[#0D0D0D] font-be-vietnam space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedReview(null)}
              aria-label="Fermer l'avis"
              className="absolute top-4 right-4 w-10 h-10 bg-white border-2 border-[#0D0D0D] text-[#0D0D0D] hover:bg-[#0D0D0D] hover:text-[#FFF8EC] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>

            <p className="text-base sm:text-lg font-semibold text-[#0D0D0D] leading-relaxed pr-10">
              &laquo;&nbsp;{selectedReview.comment}&nbsp;&raquo;
            </p>

            <div className="flex items-center justify-between pt-4 border-t-2 border-[#0D0D0D]">
              <span className="text-sm font-black uppercase text-[#0D0D0D]">
                {selectedReview.customerName}
              </span>
              <span className="text-sm font-black text-[#0D0D0D]">
                {Math.max(1, Math.min(5, selectedReview.rating || 5))}/5
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
