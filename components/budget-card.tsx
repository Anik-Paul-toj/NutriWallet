import { ArrowRight, Wallet } from "lucide-react";
import { GradientCard } from "@/components/gradient-card";
import { Button } from "@/components/button";
import { ProgressBar } from "@/components/progress-bar";

type BudgetCardProps = {
  remaining: number;
  spent: number;
  total: number;
};

export function BudgetCard({ remaining, spent, total }: BudgetCardProps) {
  const percentSpent = (spent / total) * 100;

  return (
    <GradientCard>
      <div className="space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-white/55">
              <Wallet className="h-4 w-4" /> Monthly budget
            </div>
            <div className="mt-4 font-display text-4xl font-semibold text-white">₹{remaining}</div>
            <p className="mt-2 max-w-sm text-sm leading-6 text-white/72">You have enough room to complete your nutrition goals with a low-cost plan today.</p>
          </div>
          <div className="rounded-3xl border border-white/10 bg-white/8 px-4 py-3 text-right backdrop-blur-xl">
            <div className="text-xs uppercase tracking-[0.25em] text-white/55">Spent</div>
            <div className="mt-2 text-2xl font-semibold text-white">₹{spent}</div>
          </div>
        </div>
        <ProgressBar value={spent} max={total} tone="amber" label="Budget usage" />
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-3xl border border-white/10 bg-white/8 p-4">
            <div className="text-xs uppercase tracking-[0.25em] text-white/55">Forecast</div>
            <div className="mt-2 text-sm text-white/75">Projected month-end spend stays ₹{Math.round(total - remaining + 12)} under budget if you follow the cheapest nutrition path.</div>
          </div>
          <Button variant="secondary" leadingIcon={<ArrowRight className="h-4 w-4" />} className="self-end justify-self-start md:justify-self-end">
            View forecast
          </Button>
        </div>
      </div>
    </GradientCard>
  );
}
