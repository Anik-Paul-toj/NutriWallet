"use client";

import { cn } from "@/lib/utils";

type ToggleProps = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
};

export function Toggle({ checked, onCheckedChange, label }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className="flex items-center justify-between gap-4 rounded-[22px] border border-white/10 bg-white/7 px-4 py-3 text-left"
    >
      <span className="text-sm font-medium text-white">{label}</span>
      <span className={cn("relative h-6 w-11 rounded-full border border-white/10 transition", checked ? "bg-gradient-to-r from-violet-500 to-cyan-400" : "bg-white/10")}> 
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all", checked ? "left-5" : "left-0.5")} />
      </span>
    </button>
  );
}
