"use client";

import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

type FloatingActionButtonProps = {
  label: string;
  onClick?: () => void;
  className?: string;
};

export function FloatingActionButton({ label, onClick, className }: FloatingActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-400 px-5 py-3 text-sm font-semibold text-white shadow-glow transition hover:scale-[1.02] active:scale-[0.98]",
        className,
      )}
    >
      <Plus className="h-4 w-4" />
      {label}
    </button>
  );
}
