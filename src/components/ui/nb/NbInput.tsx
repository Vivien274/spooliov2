"use client";

import React, { useId } from "react";

const FIELD_BASE =
  "nb-field w-full rounded-none bg-white border-2 border-[#0D0D0D] text-[#0D0D0D] placeholder:text-[#0D0D0D]/50 font-be-vietnam font-semibold text-base disabled:opacity-50 disabled:cursor-not-allowed";

export interface NbInputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string | null;
}

export const NbInput = React.forwardRef<HTMLInputElement, NbInputProps>(
  function NbInput({ label, error, id, className = "", ...props }, ref) {
    const generatedId = useId();
    const fieldId = id || generatedId;
    const errorId = `${fieldId}-error`;

    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label
            htmlFor={fieldId}
            className="font-be-vietnam font-black uppercase text-xs tracking-[0.06em] text-[#0D0D0D]"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`${FIELD_BASE} h-12 min-h-[48px] px-3.5 ${className}`}
          {...props}
        />
        {error && (
          <span
            id={errorId}
            role="alert"
            className="text-xs font-black text-[#0D0D0D] bg-[#FFD23F] border-2 border-[#0D0D0D] px-2.5 py-1.5"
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
  const generatedId = useId();
  const fieldId = id || generatedId;
  const errorId = `${fieldId}-error`;

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label
          htmlFor={fieldId}
          className="font-be-vietnam font-black uppercase text-xs tracking-[0.06em] text-[#0D0D0D]"
        >
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`${FIELD_BASE} min-h-[120px] p-3.5 ${className}`}
        {...props}
      />
      {error && (
        <span
          id={errorId}
          role="alert"
          className="text-xs font-black text-[#0D0D0D] bg-[#FFD23F] border-2 border-[#0D0D0D] px-2.5 py-1.5"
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
  error?: string | null;
}

export const NbSelect = React.forwardRef<HTMLSelectElement, NbSelectProps>(
  function NbSelect(
    { label, error, id, className = "", children, ...props },
    ref
  ) {
    const generatedId = useId();
    const fieldId = id || generatedId;
    const errorId = `${fieldId}-error`;

    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label
            htmlFor={fieldId}
            className="font-be-vietnam font-black uppercase text-xs tracking-[0.06em] text-[#0D0D0D]"
          >
            {label}
          </label>
        )}
        <select
          ref={ref}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`${FIELD_BASE} h-12 min-h-[48px] px-3.5 cursor-pointer ${className}`}
          {...props}
        >
          {children}
        </select>
        {error && (
          <span
            id={errorId}
            role="alert"
            className="text-xs font-black text-[#0D0D0D] bg-[#FFD23F] border-2 border-[#0D0D0D] px-2.5 py-1.5"
          >
            {error}
          </span>
        )}
      </div>
    );
  }
);
