import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type GlassCardProps = HTMLAttributes<HTMLDivElement> & {
  interactive?: boolean;
};

export function GlassCard({ className, interactive = false, ...props }: GlassCardProps) {
  return (
    <div
      className={cn(
        "glass-card rounded-[28px] border border-white/10 p-5 text-white shadow-glass transition-transform duration-300",
        interactive && "hover:-translate-y-1 hover:border-white/20 hover:shadow-glow",
        className,
      )}
      {...props}
    />
  );
}
