import React from "react";

export type NbTagVariant = "black" | "orange" | "yellow" | "sky" | "cream" | "white";

const TAG_VARIANTS: Record<NbTagVariant, string> = {
  black: "no-invert bg-[#0D0D0D] text-[#FFF8EC] border-[#0D0D0D]",
  orange: "bg-[#FF5500] text-[#0D0D0D] border-[#0D0D0D]",
  yellow: "bg-[#FFD23F] text-[#0D0D0D] border-[#0D0D0D]",
  sky: "bg-[#7CC6FF] text-[#0D0D0D] border-[#0D0D0D]",
  cream: "bg-[#FFF8EC] text-[#0D0D0D] border-[#0D0D0D]",
  white: "bg-white text-[#0D0D0D] border-[#0D0D0D]",
};

export interface NbTagProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: NbTagVariant;
}

export function NbTag({
  variant = "yellow",
  className = "",
  style,
  children,
  ...props
}: NbTagProps) {
  const inlineColor =
    variant === "black" ? { color: "#FFF8EC", ...style } : style;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-none border-2 font-be-vietnam font-black uppercase text-[11px] leading-none tracking-[0.06em] ${TAG_VARIANTS[variant]} ${className}`}
      style={inlineColor}
      {...props}
    >
      {children}
    </span>
  );
}
