import React from "react";
import { ChevronDown } from "lucide-react";

export interface NbAccordionProps {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function NbAccordion({
  title,
  defaultOpen = false,
  children,
  className = "",
}: NbAccordionProps) {
  return (
    <details
      open={defaultOpen}
      className={`group border-b-2 border-[#0D0D0D] font-be-vietnam ${className}`}
    >
      <summary className="list-none cursor-pointer py-4 sm:py-5 flex items-center justify-between gap-4 select-none focus-visible:outline-2 focus-visible:outline-[#0D0D0D]">
        <span className="font-be-vietnam font-black uppercase text-base sm:text-xl tracking-[-0.02em] text-[#0D0D0D]">
          {title}
        </span>
        <ChevronDown
          className="w-5 h-5 shrink-0 text-[#0D0D0D] transition-transform duration-150 group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className="pb-6 text-sm sm:text-base text-[#0D0D0D] leading-relaxed">
        {children}
      </div>
    </details>
  );
}
