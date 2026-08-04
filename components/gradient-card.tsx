import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type GradientCardProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
};

export function GradientCard({ className, children, ...props }: GradientCardProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[28px] bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 p-[1px] shadow-glow",
        className,
      )}
      {...props}
    >
      <div className="glass-card relative h-full rounded-[27px] p-5">{children}</div>
    </div>
  );
}
