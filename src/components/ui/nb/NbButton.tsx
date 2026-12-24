"use client";

import React from "react";
import Link from "next/link";

export type NbButtonVariant = "black" | "orange" | "cream" | "white" | "yellow";
export type NbButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<NbButtonVariant, string> = {
  black:
    "no-invert bg-[#0D0D0D] hover:bg-[#FF5500] text-[#FFF8EC] border-2 border-[#0D0D0D]",
  orange:
    "no-invert bg-[#FF5500] hover:bg-[#0D0D0D] text-[#0D0D0D] hover:text-[#FFF8EC] border-2 border-[#0D0D0D]",
  cream:
    "bg-[#FFF8EC] hover:bg-[#FFD23F] text-[#0D0D0D] border-2 border-[#0D0D0D]",
  white:
    "bg-white hover:bg-[#FFD23F] text-[#0D0D0D] border-2 border-[#0D0D0D]",
  yellow:
    "bg-[#FFD23F] hover:bg-[#0D0D0D] text-[#0D0D0D] hover:text-[#FFF8EC] border-2 border-[#0D0D0D]",
};

const SIZE_CLASSES: Record<NbButtonSize, string> = {
  sm: "h-10 px-4 text-xs",
  md: "h-12 px-6 text-xs sm:text-sm",
  lg: "h-14 px-8 text-sm sm:text-base",
};

const BASE_CLASSES =
  "inline-flex items-center justify-center gap-2 rounded-none font-be-vietnam font-black uppercase tracking-[0.05em] transition-colors duration-150 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D0D0D]";

export interface NbButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: NbButtonVariant;
  size?: NbButtonSize;
  fullWidth?: boolean;
}

export function NbButton({
  variant = "black",
  size = "md",
  fullWidth = false,
  className = "",
  style,
  children,
  ...props
}: NbButtonProps) {
  const inlineColor =
    variant === "black" ? { color: "#FFF8EC", ...style } : style;

  return (
    <button
      className={`${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${
        fullWidth ? "w-full" : ""
      } ${className}`}
      style={inlineColor}
      {...props}
    >
      {children}
    </button>
  );
}

export interface NbLinkButtonProps
  extends Omit<React.ComponentPropsWithoutRef<typeof Link>, "className"> {
  variant?: NbButtonVariant;
  size?: NbButtonSize;
  fullWidth?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export function NbLinkButton({
  variant = "black",
  size = "md",
  fullWidth = false,
  className = "",
  style,
  children,
  ...props
}: NbLinkButtonProps) {
  const inlineColor =
    variant === "black" ? { color: "#FFF8EC", ...style } : style;

  return (
    <Link
      className={`${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${
        fullWidth ? "w-full" : ""
      } ${className}`}
      style={inlineColor}
      {...props}
    >
      {children}
    </Link>
  );
}
