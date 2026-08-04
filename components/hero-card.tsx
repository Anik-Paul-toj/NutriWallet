import { GlassCard } from "@/components/glass-card";
import { cn } from "@/lib/utils";

type HeroCardProps = {
  title: string;
  subtitle: string;
  gradient?: string;
};

export function HeroCard({
  title,
  subtitle,
  gradient = "from-violet-500/30 via-indigo-500/20 to-cyan-400/10",
}: HeroCardProps) {
  return (
    <GlassCard className="relative overflow-hidden p-0 bg-transparent">
      <div
        className={cn(
          "relative overflow-hidden rounded-[28px] border border-white/10 p-6 md:p-8",
          "bg-gradient-to-br",
          gradient,
        )}
      >
        <div className="absolute inset-0 premium-grid opacity-20" />
        <div className="absolute -right-16 -top-16 h-44 w-44 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-20 left-6 h-56 w-56 rounded-full bg-cyan-300/10 blur-3xl" />
        <div className="relative space-y-3">
          <p className="text-xs uppercase tracking-[0.35em] text-white/60">NutriWallet summary</p>
          <h1 className="max-w-xl font-display text-4xl font-semibold leading-tight text-white md:text-5xl">
            {title}
          </h1>
          <p className="max-w-lg text-sm leading-6 text-white/75 md:text-base">{subtitle}</p>
        </div>
      </div>
    </GlassCard>
  );
}
