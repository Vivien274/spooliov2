"use client";

import React, { useState, useRef, useEffect } from "react";

export interface CustomSelectOption {
  value: string;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

interface CustomSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: CustomSelectOption[];
  placeholder?: string;
  icon?: React.ReactNode;
  showSearch?: boolean;
  className?: string;
}

export default function CustomSelect({
  value,
  onChange,
  options,
  placeholder = "Sélectionner...",
  icon,
  showSearch = false,
  className = "",
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const filteredOptions =
    showSearch && searchTerm.trim()
      ? options.filter((opt) =>
          opt.label.toLowerCase().includes(searchTerm.toLowerCase())
        )
      : options;

  return (
    <div ref={containerRef} className={`relative inline-block font-be-vietnam ${className}`}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        onClick={() => setIsOpen((prev) => !prev)}
        className="nb-field h-12 min-h-[48px] px-4 text-base font-bold bg-white hover:bg-[#FFD23F] border-2 border-[#0D0D0D] text-[#0D0D0D] cursor-pointer flex items-center justify-between gap-3 transition-colors min-w-[200px]"
      >
        <div className="flex items-center gap-2.5 truncate">
          {icon && <span className="text-[#0D0D0D] shrink-0">{icon}</span>}
          <span className="truncate">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {selectedOption?.count !== undefined && (
            <span className="text-xs font-black px-2 py-0.5 bg-[#FFF8EC] border border-[#0D0D0D] text-[#0D0D0D]">
              {selectedOption.count}
            </span>
          )}
          <svg
            className={`w-4 h-4 text-[#0D0D0D] transition-transform duration-150 ${
              isOpen ? "rotate-180" : ""
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </button>

      {isOpen && (
        <div className="absolute right-0 sm:left-0 mt-1 w-64 max-h-80 overflow-hidden bg-[#FFF8EC] border-2 border-[#0D0D0D] z-50 flex flex-col divide-y-2 divide-[#0D0D0D]">
          {showSearch && options.length > 7 && (
            <div className="p-2.5 bg-[#FFF8EC]">
              <input
                type="text"
                placeholder="Rechercher..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                autoFocus
                className="nb-field w-full h-12 min-h-[48px] px-3 text-base bg-white border-2 border-[#0D0D0D] text-[#0D0D0D] placeholder:text-[#0D0D0D]/50"
              />
            </div>
          )}

          <div className="p-1.5 overflow-y-auto max-h-64 space-y-1">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-3 text-center text-xs font-bold text-[#0D0D0D]/70">
                Aucun résultat
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                      setSearchTerm("");
                    }}
                    className={`w-full px-3 py-2.5 text-xs font-black uppercase tracking-[0.03em] flex items-center justify-between transition-colors cursor-pointer text-left ${
                      isSelected
                        ? "no-invert bg-[#0D0D0D] text-[#FFF8EC]"
                        : "bg-transparent text-[#0D0D0D] hover:bg-[#FFD23F]"
                    }`}
                    style={isSelected ? { color: "#FFF8EC" } : undefined}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      {opt.icon && <span className="text-sm">{opt.icon}</span>}
                      <span className="truncate">{opt.label}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {opt.count !== undefined && (
                        <span
                          className={`text-[10px] font-black px-1.5 py-0.5 border ${
                            isSelected
                              ? "border-[#FFF8EC]/40 text-[#FFF8EC]"
                              : "border-[#0D0D0D] bg-white text-[#0D0D0D]"
                          }`}
                        >
                          {opt.count}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
