import { cn } from "@/lib/utils";

type ProgressBarProps = {
  value: number;
  max: number;
  tone?: "violet" | "cyan" | "mint" | "amber" | "coral";
  label?: string;
};

const toneMap = {
  violet: "from-violet-500 to-fuchsia-500",
  cyan: "from-cyan-400 to-sky-400",
  mint: "from-emerald-400 to-cyan-300",
  amber: "from-amber-300 to-orange-400",
  coral: "from-rose-400 to-pink-500",
};

export function ProgressBar({ value, max, tone = "violet", label }: ProgressBarProps) {
  const percent = Math.min((value / max) * 100, 100);

  return (
    <div className="space-y-2">
      {label ? <div className="flex items-center justify-between text-xs text-white/60"><span>{label}</span><span>{Math.round(percent)}%</span></div> : null}
      <div className="h-2 overflow-hidden rounded-full bg-white/8">
        <div className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-500", toneMap[tone])} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
