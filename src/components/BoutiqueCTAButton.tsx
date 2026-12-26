"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface BoutiqueCTAButtonProps {
  label: string;
  sublabel?: string;
  badge?: string;
  href?: string;
}

export default function BoutiqueCTAButton({
  label,
  sublabel = "+40 Fidgets & Créations 3D faits à Comines",
  badge = "BOUTIQUE OFFICIELLE",
  href = "/boutique",
}: BoutiqueCTAButtonProps) {
  return (
    <div className="flex justify-center w-full my-6 select-none font-be-vietnam">
      <Link
        href={href}
        className="no-invert group w-full max-w-xl bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] border-2 border-[#0D0D0D] p-5 sm:p-6 flex items-center justify-between gap-4 transition-colors cursor-pointer"
        style={{ color: "#FFF8EC" }}
      >
        <div className="flex flex-col text-left min-w-0 gap-1">
          <span className="inline-block w-fit text-[10px] font-black uppercase tracking-[0.08em] bg-[#FFD23F] text-[#0D0D0D] px-2 py-0.5">
            {badge}
          </span>
          <span
            className="text-lg sm:text-xl font-black uppercase tracking-[-0.02em] leading-tight truncate"
            style={{ color: "#FFF8EC" }}
          >
            {label}
          </span>
          <span
            className="text-xs font-semibold opacity-85 truncate"
            style={{ color: "#FFF8EC" }}
          >
            {sublabel}
          </span>
        </div>

        <span className="w-11 h-11 bg-[#FFF8EC] text-[#0D0D0D] border-2 border-[#0D0D0D] flex items-center justify-center shrink-0">
          <ArrowRight className="w-5 h-5" style={{ color: "#0D0D0D" }} aria-hidden="true" />
        </span>
      </Link>
    </div>
  );
}
