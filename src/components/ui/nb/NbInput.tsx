"use client";

import React from "react";

const FIELD_BASE =
  "w-full rounded-none bg-white border-2 border-[#0D0D0D] text-[#0D0D0D] placeholder:text-[#0D0D0D]/50 font-be-vietnam font-semibold text-sm focus:outline-none focus:bg-[#FFF8EC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D] disabled:opacity-50 disabled:cursor-not-allowed transition-colors";

export interface NbInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string | null;
}

export const NbInput = React.forwardRef<HTMLInputElement, NbInputProps>(
  function NbInput({ label, error, id, className = "", ...props }, ref) {
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label
            htmlFor={id}
            className="font-be-vietnam font-black uppercase text-xs tracking-[0.06em] text-[#0D0D0D]"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={id}
          className={`${FIELD_BASE} h-12 px-3.5 ${className}`}
          {...props}
        />
        {error && (
          <span
            role="alert"
            className="text-xs font-black text-[#0D0D0D] bg-[#FFD23F] border-2 border-[#0D0D0D] px-2.5 py-1"
          >
            {error}
          </span>
        )}
      </div>
    );
  }
);

export interface NbTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string | null;
}

export const NbTextarea = React.forwardRef<
  HTMLTextAreaElement,
  NbTextareaProps
>(function NbTextarea({ label, error, id, className = "", ...props }, ref) {
  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label
          htmlFor={id}
          className="font-be-vietnam font-black uppercase text-xs tracking-[0.06em] text-[#0D0D0D]"
        >
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={id}
        className={`${FIELD_BASE} p-3.5 ${className}`}
        {...props}
      />
      {error && (
        <span
          role="alert"
          className="text-xs font-black text-[#0D0D0D] bg-[#FFD23F] border-2 border-[#0D0D0D] px-2.5 py-1"
        >
          {error}
        </span>
      )}
    </div>
  );
});

export interface NbSelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
}

export const NbSelect = React.forwardRef<HTMLSelectElement, NbSelectProps>(
  function NbSelect({ label, id, className = "", children, ...props }, ref) {
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label
            htmlFor={id}
            className="font-be-vietnam font-black uppercase text-xs tracking-[0.06em] text-[#0D0D0D]"
          >
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={id}
          className={`${FIELD_BASE} h-12 px-3.5 cursor-pointer ${className}`}
          {...props}
        >
          {children}
        </select>
      </div>
    );
  }
);
