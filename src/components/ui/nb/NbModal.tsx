"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";

export interface NbModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function NbModal({
  isOpen,
  onClose,
  title,
  children,
  maxWidthClass = "max-w-lg",
}: NbModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100000] bg-[#0D0D0D]/75 flex items-center justify-center p-4 font-be-vietnam"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full ${maxWidthClass} rounded-none bg-[#FFF8EC] border-2 border-[#0D0D0D] text-[#0D0D0D] p-6 sm:p-8`}
      >
        <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b-2 border-[#0D0D0D]">
          <h2 className="font-be-vietnam font-black uppercase text-xl sm:text-2xl leading-tight tracking-[-0.02em] text-[#0D0D0D]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="w-10 h-10 shrink-0 border-2 border-[#0D0D0D] bg-white hover:bg-[#FFD23F] text-[#0D0D0D] flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]"
          >
            <X className="w-5 h-5" style={{ color: "#0D0D0D" }} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
