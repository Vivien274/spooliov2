import React from "react";

export type NbAlertVariant = "error" | "success" | "warning" | "info";

const ALERT_VARIANTS: Record<NbAlertVariant, string> = {
  error: "no-invert bg-[#0D0D0D] text-[#FFF8EC] border-[#0D0D0D]",
  warning: "bg-[#FFD23F] text-[#0D0D0D] border-[#0D0D0D]",
  success: "bg-[#FFF8EC] text-[#0D0D0D] border-[#0D0D0D]",
  info: "bg-[#7CC6FF] text-[#0D0D0D] border-[#0D0D0D]",
};

export interface NbAlertProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: NbAlertVariant;
  title?: string;
}

export function NbAlert({
  variant = "warning",
  title,
  className = "",
  style,
  children,
  ...props
}: NbAlertProps) {
  const isError = variant === "error";
  const role = isError || variant === "warning" ? "alert" : "status";
  const inlineColor = isError ? { color: "#FFF8EC", ...style } : style;

  return (
    <div
      role={role}
      className={`rounded-none border-2 px-4 py-3 font-be-vietnam text-xs sm:text-sm font-bold leading-snug ${ALERT_VARIANTS[variant]} ${className}`}
      style={inlineColor}
      {...props}
    >
      {title && (
        <strong
          className="block font-black uppercase tracking-[0.04em] mb-1"
          style={isError ? { color: "#FF5500" } : undefined}
        >
          {title}
        </strong>
      )}
      <div>{children}</div>
    </div>
  );
}
