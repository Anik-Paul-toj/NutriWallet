"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

type ProgressRingProps = {
  value: number;
  max: number;
  label: string;
  unit: string;
  tone?: "violet" | "cyan" | "mint" | "amber" | "coral";
  size?: number;
};

const toneMap = {
  violet: "stroke-violet-400",
  cyan: "stroke-cyan-300",
  mint: "stroke-emerald-300",
  amber: "stroke-amber-300",
  coral: "stroke-rose-300",
};

export function ProgressRing({ value, max, label, unit, tone = "violet", size = 112 }: ProgressRingProps) {
  const radius = 46;
  const stroke = 8;
  const circumference = 2 * Math.PI * radius;
  const percentage = Math.min(value / max, 1);
  const dashOffset = circumference * (1 - percentage);

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox="0 0 112 112" className="-rotate-90">
          <circle cx="56" cy="56" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} />
          <motion.circle
            cx="56"
            cy="56"
            r={radius}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            className={cn(toneMap[tone])}
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="font-display text-2xl font-semibold leading-none text-white">{Math.round(percentage * 100)}%</div>
          <div className="mt-1 text-[11px] uppercase tracking-[0.24em] text-white/55">{label}</div>
        </div>
      </div>
      <div className="text-sm text-white/70">
        {value}
        {unit} of {max}
        {unit}
      </div>
    </div>
  );
}
