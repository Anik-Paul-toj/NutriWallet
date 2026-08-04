import { ArrowUpRight, ArrowDownRight, Minus } from "lucide-react";
import { GlassCard } from "@/components/glass-card";
import { cn } from "@/lib/utils";

type MetricCardProps = {
  label: string;
  value: string;
  delta: string;
  tone?: "violet" | "cyan" | "mint" | "amber" | "coral";
};

const toneStyles = {
  violet: "from-violet-500/20 to-fuchsia-500/5",
  cyan: "from-cyan-400/20 to-sky-500/5",
  mint: "from-emerald-400/20 to-cyan-400/5",
  amber: "from-amber-400/20 to-orange-500/5",
  coral: "from-rose-400/20 to-pink-500/5",
};

export function MetricCard({ label, value, delta, tone = "violet" }: MetricCardProps) {
  const icon = delta.startsWith("+") ? <ArrowUpRight className="h-4 w-4" /> : delta.startsWith("-") ? <ArrowDownRight className="h-4 w-4" /> : <Minus className="h-4 w-4" />;

  return (
    <GlassCard interactive className={cn("relative overflow-hidden bg-gradient-to-br", toneStyles[tone])}>
      <div className="absolute inset-0 bg-glass-sheen opacity-60" />
      <div className="relative space-y-3">
        <div className="flex items-center justify-between text-xs uppercase tracking-[0.25em] text-white/55">
          <span>{label}</span>
          <span className="flex items-center gap-1 text-white/70">{icon}{delta}</span>
        </div>
        <div className="font-display text-4xl font-semibold leading-none">{value}</div>
      </div>
    </GlassCard>
  );
}
