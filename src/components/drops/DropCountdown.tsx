"use client";

import { useEffect, useState } from "react";
import { DropTheme } from "@/lib/drops";

interface DropCountdownProps {
  targetDate: string;
  className?: string;
  compact?: boolean;
  theme?: DropTheme;
  onExpire?: () => void;
}

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
}

function calculateTimeRemaining(target: string): TimeRemaining {
  const diff = new Date(target).getTime() - new Date().getTime();

  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true };
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);

  return { days, hours, minutes, seconds, isExpired: false };
}

export default function DropCountdown({
  targetDate,
  className = "",
  compact = false,
  theme,
  onExpire,
}: DropCountdownProps) {
  const [mounted, setMounted] = useState(false);
  const [time, setTime] = useState<TimeRemaining>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isExpired: false,
  });

  useEffect(() => {
    setMounted(true);
    const initial = calculateTimeRemaining(targetDate);
    setTime(initial);

    const interval = setInterval(() => {
      const nextTime = calculateTimeRemaining(targetDate);
      setTime(nextTime);
      if (nextTime.isExpired) {
        clearInterval(interval);
        onExpire?.();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [targetDate, onExpire]);

  if (!mounted) {
    return (
      <div className={`flex items-center gap-2 opacity-60 ${className}`}>
        <span
          className="text-xs font-mono font-bold"
          style={theme?.subtitleColor ? { color: theme.subtitleColor } : undefined}
        >
          Chargement du compte à rebours…
        </span>
      </div>
    );
  }

  if (time.isExpired) {
    return (
      <div className={`inline-flex items-center gap-2 px-3 py-1.5 bg-[#FFD23F] border-2 border-[#0D0D0D] text-[#0D0D0D] text-xs font-black uppercase tracking-[0.06em] ${className}`}>
        <span>Drop en cours</span>
      </div>
    );
  }

  const boxBg = theme?.cardBgColor || "#FFFFFF";
  const boxBorder = theme?.borderColor || "#0D0D0D";
  const textColor = theme?.textColor || "#0D0D0D";
  const labelColor = theme?.subtitleColor || "#0D0D0D";
  const accentColor = theme?.accentColor || "#FF5500";

  if (compact) {
    return (
      <div className={`flex items-center gap-1.5 text-xs font-mono font-bold ${className}`} style={{ color: textColor }}>
        <span className="px-1.5 py-0.5 border-2" style={{ backgroundColor: boxBg, borderColor: boxBorder }}>
          {time.days}j
        </span>
        <span>:</span>
        <span className="px-1.5 py-0.5 border-2" style={{ backgroundColor: boxBg, borderColor: boxBorder }}>
          {String(time.hours).padStart(2, "0")}h
        </span>
        <span>:</span>
        <span className="px-1.5 py-0.5 border-2" style={{ backgroundColor: boxBg, borderColor: boxBorder }}>
          {String(time.minutes).padStart(2, "0")}m
        </span>
        <span>:</span>
        <span className="px-1.5 py-0.5 border-2" style={{ backgroundColor: boxBg, borderColor: boxBorder, color: accentColor }}>
          {String(time.seconds).padStart(2, "0")}s
        </span>
      </div>
    );
  }

  const cells = [
    { val: String(time.days), label: "Jours", accent: false },
    { val: String(time.hours).padStart(2, "0"), label: "Heures", accent: false },
    { val: String(time.minutes).padStart(2, "0"), label: "Min", accent: false },
    { val: String(time.seconds).padStart(2, "0"), label: "Sec", accent: true },
  ];

  return (
    <div className={`flex items-center gap-2 sm:gap-3 ${className}`}>
      {cells.map((c, idx) => (
        <div key={c.label} className="flex items-center gap-2 sm:gap-3">
          <div
            className="flex flex-col items-center justify-center min-w-14 sm:min-w-16 p-2 sm:p-2.5 border-2"
            style={{
              backgroundColor: boxBg,
              borderColor: c.accent ? accentColor : boxBorder,
            }}
          >
            <span
              className="text-xl sm:text-2xl font-black font-mono leading-none tabular-nums"
              style={{ color: c.accent ? accentColor : textColor }}
            >
              {c.val}
            </span>
            <span
              className="text-[10px] uppercase font-black tracking-wider mt-1"
              style={{ color: c.accent ? accentColor : labelColor }}
            >
              {c.label}
            </span>
          </div>
          {idx < cells.length - 1 && (
            <span className="font-black text-lg" style={{ color: labelColor }}>
              :
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
