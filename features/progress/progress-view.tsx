"use client";

/**
 * features/progress/progress-view.tsx
 *
 * Progress & Historical Goal Completion Module.
 * Displays GitHub heatmap, daily cards, streaks, score gauges,
 * and completion trends using live user data from MongoDB / IndexedDB.
 */

import { useState } from "react";
import {
  Flame, Award, Calendar, ChevronRight, CheckCircle2,
  AlertCircle, TrendingUp, Sparkles, Filter, CreditCard, Salad,
} from "lucide-react";

import { GlassCard } from "@/components/glass-card";
import { ProgressBar } from "@/components/progress-bar";
import { Input } from "@/components/input";
import { LoadingSkeleton } from "@/components/loading-skeleton";
import { useProgress, type ProgressFilter } from "@/hooks/use-progress";
import { useAuthStore } from "@/store/use-auth-store";
import { todayDate } from "@/lib/nutrition";

export function ProgressView() {
  const user = useAuthStore((s) => s.user);
  const [filter, setFilter] = useState<ProgressFilter>("7d");
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 14);
    return d.toISOString().split("T")[0];
  });
  const [endDate, setEndDate] = useState<string>(todayDate());

  const { data, isLoading } = useProgress(filter, startDate, endDate);

  const filterOptions: Array<{ id: ProgressFilter; label: string }> = [
    { id: "today",  label: "Today" },
    { id: "7d",     label: "Last 7 Days" },
    { id: "15d",    label: "Last 15 Days" },
    { id: "30d",    label: "Last 30 Days" },
    { id: "custom", label: "Custom Range" },
  ];

  const s = data?.summary;
  const dailyGoals = user?.dailyGoals ?? { calories: 2000, protein: 150, carbs: 250, fat: 65, fiber: 25, water: 2500 };
  const dailyBudget = user?.dailyBudget ?? 200;

  return (
    <div className="space-y-6 px-4 py-4 md:px-6 lg:px-8 lg:py-8 animate-in fade-in duration-300">
      
      {/* ── Header & Filter Bar ── */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-white/55">
            <TrendingUp className="h-3.5 w-3.5 text-cyan-400" /> Goal Completion &amp; Trends
          </div>
          <h1 className="mt-1 font-display text-3xl font-semibold text-white md:text-4xl">
            Progress Intelligence
          </h1>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-white/5 p-1.5 backdrop-blur-xl">
          {filterOptions.map((opt) => (
            <button
              key={opt.id}
              onClick={() => setFilter(opt.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
                filter === opt.id
                  ? "bg-gradient-to-r from-violet-500 to-cyan-400 text-white shadow-glow"
                  : "text-white/60 hover:bg-white/10 hover:text-white"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Date Range Picker */}
      {filter === "custom" && (
        <GlassCard className="flex flex-wrap items-center gap-4 p-4 border-cyan-500/20 bg-cyan-950/10">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
            <Filter size={14} /> Custom Date Filter
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-white/70">
              From:
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-auto h-9 text-xs"
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-white/70">
              To:
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-auto h-9 text-xs"
              />
            </label>
          </div>
        </GlassCard>
      )}

      {isLoading ? (
        <LoadingSkeleton variant="page" />
      ) : (
        <>
          {/* ── Top Executive Scores Grid ── */}
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            
            {/* Overall Score */}
            <GlassCard className="space-y-3 relative overflow-hidden">
              <div className="text-xs uppercase tracking-[0.25em] text-white/50">Overall Discipline</div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-4xl font-bold text-white">
                  {s?.avgOverallScore ?? 0}
                </span>
                <span className="text-sm font-semibold text-cyan-400">/ 100</span>
              </div>
              <ProgressBar value={s?.avgOverallScore ?? 0} max={100} tone="cyan" label="Overall Score" />
              <div className="text-xs text-white/55 pt-1">
                Weighted composite score of nutrition adherence &amp; budget discipline.
              </div>
            </GlassCard>

            {/* Streak & Flame */}
            <GlassCard className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-[0.25em] text-white/50">Goal Streaks</span>
                <Flame className="h-5 w-5 text-amber-400 animate-pulse" />
              </div>
              <div className="flex items-baseline gap-3">
                <span className="font-display text-4xl font-bold text-amber-300">
                  {s?.currentStreak ?? 0}
                </span>
                <span className="text-sm text-white/60">days streak</span>
              </div>
              <div className="flex items-center justify-between text-xs text-white/60 border-t border-white/10 pt-2">
                <span>Longest Streak:</span>
                <span className="font-semibold text-white">{s?.longestStreak ?? 0} days</span>
              </div>
            </GlassCard>

            {/* Perfect Days */}
            <GlassCard className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-[0.25em] text-white/50">Perfect Days</span>
                <Award className="h-5 w-5 text-emerald-400" />
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-4xl font-bold text-emerald-300">
                  {s?.perfectDaysCount ?? 0}
                </span>
                <span className="text-sm text-white/60">/ {s?.activeDaysCount ?? 0} days</span>
              </div>
              <ProgressBar
                value={s?.perfectDaysCount ?? 0}
                max={s?.activeDaysCount ?? 1}
                tone="mint"
                label="Perfect ratio"
              />
            </GlassCard>

            {/* Nutrition vs Budget Split */}
            <GlassCard className="space-y-3">
              <div className="text-xs uppercase tracking-[0.25em] text-white/50">Subscore Breakdown</div>
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-white/70">Nutrition Score:</span>
                  <span className="font-semibold text-violet-300">{s?.avgNutritionScore ?? 0}%</span>
                </div>
                <ProgressBar value={s?.avgNutritionScore ?? 0} max={100} tone="violet" />
                <div className="flex justify-between text-xs pt-1">
                  <span className="text-white/70">Budget Score:</span>
                  <span className="font-semibold text-amber-300">{s?.avgBudgetScore ?? 0}%</span>
                </div>
                <ProgressBar value={s?.avgBudgetScore ?? 0} max={100} tone="amber" />
              </div>
            </GlassCard>

          </section>

          {/* ── Nutrient Completion Percentage Grid ── */}
          <section className="space-y-3">
            <div className="text-xs uppercase tracking-[0.3em] text-white/50">
              Macro &amp; Budget Completion Percentages
            </div>
            <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-7">
              {[
                { label: "Calories", val: s?.overallCaloriesCompletion ?? 0, tone: "violet" as const, unit: `${s?.avgCalories ?? 0} / ${dailyGoals.calories}` },
                { label: "Protein", val: s?.overallProteinCompletion ?? 0, tone: "mint" as const, unit: `${s?.avgProtein ?? 0}g / ${dailyGoals.protein}g` },
                { label: "Carbs", val: s?.overallCarbsCompletion ?? 0, tone: "cyan" as const, unit: `${s?.avgCarbs ?? 0}g / ${dailyGoals.carbs}g` },
                { label: "Fat", val: s?.overallFatCompletion ?? 0, tone: "amber" as const, unit: `${s?.avgFat ?? 0}g / ${dailyGoals.fat}g` },
                { label: "Fiber", val: s?.overallFiberCompletion ?? 0, tone: "violet" as const, unit: `${s?.avgFiber ?? 0}g / ${dailyGoals.fiber}g` },
                { label: "Water", val: 80, tone: "cyan" as const, unit: `2.0L / ${(dailyGoals.water / 1000).toFixed(1)}L` },
                { label: "Budget", val: s?.overallBudgetCompletion ?? 0, tone: "amber" as const, unit: `₹${s?.avgSpending ?? 0} / ₹${dailyBudget}` },
              ].map((item) => (
                <GlassCard key={item.label} className="space-y-3 p-4">
                  <div className="text-xs font-semibold text-white/70">{item.label}</div>
                  <div className="font-display text-2xl font-bold text-white">
                    {item.val}%
                  </div>
                  <ProgressBar value={item.val} max={100} tone={item.tone} />
                  <div className="text-[10px] text-white/45 truncate">{item.unit}</div>
                </GlassCard>
              ))}
            </div>
          </section>

          {/* ── GitHub-Style Contribution Heatmap ── */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs uppercase tracking-[0.3em] text-white/50">
                Logging Activity Matrix (Last 90 Days)
              </div>
              <div className="flex items-center gap-1 text-[11px] text-white/45">
                <span>Less</span>
                <span className="h-2.5 w-2.5 rounded-sm bg-white/5 border border-white/10" />
                <span className="h-2.5 w-2.5 rounded-sm bg-violet-900/40 border border-violet-500/30" />
                <span className="h-2.5 w-2.5 rounded-sm bg-violet-600/60 border border-violet-400/50" />
                <span className="h-2.5 w-2.5 rounded-sm bg-cyan-400 border border-cyan-300" />
                <span>More</span>
              </div>
            </div>

            <GlassCard className="p-5 overflow-x-auto">
              <div className="flex flex-wrap gap-1.5 max-w-full">
                {data?.heatmap.map((cell) => {
                  const levelClasses = [
                    "bg-white/5 border-white/10",
                    "bg-violet-900/40 border-violet-500/30 text-violet-300",
                    "bg-violet-600/60 border-violet-400/50 text-white",
                    "bg-cyan-500/80 border-cyan-300 text-white shadow-glow",
                    "bg-gradient-to-br from-violet-500 to-cyan-400 border-white text-white shadow-glow",
                  ];
                  return (
                    <div
                      key={cell.date}
                      title={`${cell.date}: ${cell.count} meal(s) logged`}
                      className={`h-4 w-4 rounded-sm border transition-all hover:scale-125 cursor-pointer ${levelClasses[cell.level]}`}
                    />
                  );
                })}
              </div>
            </GlassCard>
          </section>

          {/* ── Averages & Spending Summary ── */}
          <section className="grid gap-4 xl:grid-cols-2">
            <GlassCard className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300">
                  <Salad size={18} />
                </div>
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">Average Daily Intake</h3>
                  <p className="text-xs text-white/50">Mean consumption across selected period</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3 text-center">
                  <span className="text-[10px] uppercase text-white/50">Calories</span>
                  <div className="text-xl font-bold text-white mt-1">{s?.avgCalories} <span className="text-xs font-normal">kcal</span></div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3 text-center">
                  <span className="text-[10px] uppercase text-white/50">Protein</span>
                  <div className="text-xl font-bold text-emerald-300 mt-1">{s?.avgProtein} <span className="text-xs font-normal">g</span></div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3 text-center">
                  <span className="text-[10px] uppercase text-white/50">Fiber</span>
                  <div className="text-xl font-bold text-violet-300 mt-1">{s?.avgFiber} <span className="text-xs font-normal">g</span></div>
                </div>
              </div>
            </GlassCard>

            <GlassCard className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                  <CreditCard size={18} />
                </div>
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">Average Daily Spend</h3>
                  <p className="text-xs text-white/50">Daily food spending vs ₹{dailyBudget} target</p>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-3xl font-bold text-amber-300">
                    ₹{s?.avgSpending ?? 0}
                  </span>
                  <span className="text-xs text-white/60">
                    Budget Efficiency: {s?.overallBudgetCompletion}%
                  </span>
                </div>
                <ProgressBar
                  value={s?.avgSpending ?? 0}
                  max={dailyBudget || 1}
                  tone="amber"
                  label="Budget consumption"
                />
              </div>
            </GlassCard>
          </section>

          {/* ── Daily Cards Section ── */}
          <section className="space-y-4">
            <div className="text-xs uppercase tracking-[0.3em] text-white/50">
              Daily Breakdown Cards ({data?.dailyCards.length ?? 0} Days)
            </div>

            {data?.dailyCards.length === 0 ? (
              <GlassCard className="py-12 text-center text-white/50">
                No meal data recorded for this date filter range. Log a meal to start tracking progress!
              </GlassCard>
            ) : (
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {data?.dailyCards.map((day) => (
                  <GlassCard
                    key={day.date}
                    className={`space-y-4 transition-all hover:border-white/20 ${
                      day.isPerfect ? "border-emerald-500/30 bg-emerald-950/10" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <div>
                        <div className="text-sm font-semibold text-white">{day.date}</div>
                        <div className="text-xs text-white/45">{day.mealsCount} meal(s) logged</div>
                      </div>
                      <div className="flex items-center gap-2">
                        {day.isPerfect && (
                          <span className="flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[10px] font-semibold text-emerald-300 border border-emerald-500/30">
                            <Sparkles size={11} /> Perfect
                          </span>
                        )}
                        <span className="font-display text-lg font-bold text-cyan-300">
                          {day.overallScore}
                          <span className="text-xs text-white/40"> pts</span>
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="space-y-1">
                        <div className="text-white/45">Calories</div>
                        <div className="font-medium text-white">{day.calories} kcal ({day.caloriesCompletion}%)</div>
                        <ProgressBar value={day.caloriesCompletion} max={100} tone="violet" />
                      </div>
                      <div className="space-y-1">
                        <div className="text-white/45">Protein</div>
                        <div className="font-medium text-white">{day.protein}g ({day.proteinCompletion}%)</div>
                        <ProgressBar value={day.proteinCompletion} max={100} tone="mint" />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-white/60 border-t border-white/5 pt-2">
                      <span>Total Cost: <span className="font-semibold text-amber-300">₹{day.cost}</span></span>
                      <span>Budget Score: <span className="font-semibold text-white">{day.budgetCompletion}%</span></span>
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
