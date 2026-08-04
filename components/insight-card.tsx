import { GlassCard } from "@/components/glass-card";
import { cn } from "@/lib/utils";

type InsightCardProps = {
  title: string;
  description: string;
  label: string;
  type: "success" | "warning" | "info";
};

const toneStyles = {
  success: "from-emerald-500/20 to-cyan-500/5",
  warning: "from-amber-400/20 to-orange-500/5",
  info: "from-violet-500/20 to-indigo-500/5",
};

export function InsightCard({ title, description, label, type }: InsightCardProps) {
  return (
    <GlassCard className={cn("relative overflow-hidden bg-gradient-to-br", toneStyles[type])}>
      <div className="relative space-y-3">
        <div className="text-xs uppercase tracking-[0.3em] text-white/55">{label}</div>
        <h3 className="text-lg font-semibold text-white">{title}</h3>
        <p className="text-sm leading-6 text-white/72">{description}</p>
      </div>
    </GlassCard>
  );
}
