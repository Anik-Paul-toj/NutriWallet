"use client";

import { ArrowRight, Trash2, Copy, Edit3 } from "lucide-react";
import { useState } from "react";
import { MetricCard } from "@/components/metric-card";
import { ProgressRing } from "@/components/progress-ring";
import { BudgetCard } from "@/components/budget-card";
import { Button } from "@/components/button";
import { FloatingActionButton } from "@/components/floating-action-button";
import { Modal } from "@/components/modal";
import { formatNumber } from "@/lib/format";
import { useAuthStore } from "@/store/use-auth-store";
import { useMealStore, selectDailySummary, selectTodayMeals, selectAddMealOpen } from "@/store/use-meal-store";
import { useDailySummary, useMeals, useMealMutations } from "@/hooks/use-meals";
import { AddMealModal } from "@/features/meals/add-meal-modal";
import { todayDate } from "@/lib/nutrition";
import type { MealLog } from "@/types/meal";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function mlToL(ml: number): number {
  return parseFloat((ml / 1000).toFixed(1));
}

function fmt(n: number, decimals = 0): string {
  return n.toFixed(decimals);
}

// ─── Today's Meal Row ─────────────────────────────────────────────────────────

function MealRow({ meal, onEdit }: { meal: MealLog; onEdit: (m: MealLog) => void }) {
  const { deleteMeal, duplicateMeal } = useMealMutations();
  const c = meal.calculated || { calories: meal.totalCalories, protein: meal.totalProtein };

  const firstItemEmoji = meal.items?.[0]?.emoji || meal.food?.emoji || "🍽️";
  const itemNames = meal.items?.length
    ? meal.items.map((i) => i.foodName).join(", ")
    : meal.food?.name || "Logged Meal";

  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/8 bg-white/5 p-3.5 backdrop-blur-md">
      <div className="flex items-center gap-3 min-w-0">
        <span className="text-2xl shrink-0">{firstItemEmoji}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="truncate text-sm font-semibold text-white">
              {meal.mealName || meal.mealType}
            </span>
            <span className="shrink-0 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-cyan-300">
              {meal.items?.length || 1} item{meal.items?.length !== 1 ? "s" : ""}
            </span>
          </div>
          <div className="truncate text-xs text-white/50 mt-0.5">
            {itemNames}
          </div>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-white/45 font-mono">
            <span>{Math.round(meal.totalCalories || c.calories)} kcal</span>
            <span>·</span>
            <span>{(meal.totalProtein || c.protein).toFixed(1)}g protein</span>
            <span>·</span>
            <span>₹{meal.totalCost || meal.pricePaid}</span>
            <span>·</span>
            <span>{meal.time}</span>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => onEdit(meal)}
          className="rounded-full p-1.5 text-white/40 transition hover:bg-white/10 hover:text-white"
          aria-label="Edit meal"
          title="Edit meal"
        >
          <Edit3 size={14} />
        </button>
        <button
          type="button"
          onClick={() => duplicateMeal.mutate(meal)}
          disabled={duplicateMeal.isPending}
          className="rounded-full p-1.5 text-white/40 transition hover:bg-white/10 hover:text-white"
          aria-label="Duplicate meal"
          title="Duplicate meal"
        >
          <Copy size={14} />
        </button>
        <button
          type="button"
          onClick={() => deleteMeal.mutate(meal.id)}
          disabled={deleteMeal.isPending}
          className="rounded-full p-1.5 text-white/40 transition hover:bg-rose-500/20 hover:text-rose-400"
          aria-label="Delete meal"
          title="Delete meal"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}

// ─── View ─────────────────────────────────────────────────────────────────────

export function DashboardView() {
  const user        = useAuthStore((s) => s.user);
  const summary     = useMealStore(selectDailySummary);
  const meals       = useMealStore(selectTodayMeals);
  const addMealOpen = useMealStore(selectAddMealOpen);
  const setAddMealOpen = useMealStore((s) => s.setAddMealOpen);

  const [editMeal, setEditMeal] = useState<MealLog | null>(null);

  // Load today's meals and daily summary on mount — single source of truth
  useMeals(todayDate());
  useDailySummary(todayDate());

  if (!user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white/80" />
      </div>
    );
  }

  const g          = user.dailyGoals;
  const spent      = summary?.totalCost        ?? 0;
  const remaining  = summary?.remainingBudget  ?? user.dailyBudget;

  const metrics = [
    {
      label: "Budget Remaining",
      value: `₹${formatNumber(remaining)}`,
      delta: `₹${formatNumber(spent)} spent today`,
      tone: "violet" as const,
    },
    {
      label: "Calories",
      value: `${fmt(summary?.totalCalories ?? 0)} kcal`,
      delta: `${fmt(summary?.remainingCalories ?? g.calories)} remaining`,
      tone: "cyan" as const,
    },
    {
      label: "Protein",
      value: `${fmt(summary?.totalProtein ?? 0, 1)}g`,
      delta: `${fmt(summary?.remainingProtein ?? g.protein, 1)}g remaining`,
      tone: "mint" as const,
    },
    {
      label: "Meals Today",
      value: String(meals.length),
      delta: `${meals.length} logged`,
      tone: "amber" as const,
    },
  ];

  const rings = [
    { label: "Calories", value: summary?.totalCalories ?? 0,           max: g.calories,        unit: "kcal", tone: "violet" as const },
    { label: "Protein",  value: summary?.totalProtein  ?? 0,           max: g.protein,         unit: "g",    tone: "mint"   as const },
    { label: "Carbs",    value: summary?.totalCarbs    ?? 0,           max: g.carbs,           unit: "g",    tone: "cyan"   as const },
    { label: "Fat",      value: summary?.totalFat      ?? 0,           max: g.fat,             unit: "g",    tone: "amber"  as const },
    { label: "Fiber",    value: summary?.totalFiber    ?? 0,           max: g.fiber,           unit: "g",    tone: "violet" as const },
    { label: "Water",    value: 0,                                      max: mlToL(g.water),    unit: "L",    tone: "cyan"   as const },
  ];

  return (
    <div className="space-y-6 px-4 py-4 md:px-6 lg:px-8 lg:py-8">
      {/* Page header */}
      <div>
        <div className="text-xs uppercase tracking-[0.3em] text-white/55">Dashboard</div>
        <h1 className="mt-2 font-display text-4xl font-semibold text-white">
          Good Day, {user.name} 👋
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/60">
          Track multi-item meals, hit your nutrition targets, and stay within your monthly budget.
        </p>
      </div>

      {/* Metrics grid */}
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {metrics.map((m) => (
          <MetricCard key={m.label} label={m.label} value={m.value} delta={m.delta} tone={m.tone} />
        ))}
      </section>

      {/* Budget + goal rings */}
      <section className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <BudgetCard
          remaining={remaining}
          spent={spent}
          total={user.dailyBudget}
        />
        <div className="glass-card rounded-[28px] p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-[0.3em] text-white/55">Goal completion</div>
              <h2 className="mt-2 text-2xl font-semibold text-white">Daily targets</h2>
            </div>
            <Button variant="secondary" size="sm" leadingIcon={<ArrowRight className="h-4 w-4" />}>
              View all
            </Button>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {rings.map((r) => (
              <ProgressRing
                key={r.label}
                value={r.value}
                max={r.max}
                label={r.label}
                unit={r.unit}
                tone={r.tone}
                size={104}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Today's meals */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-[0.3em] text-white/55">Today</div>
            <h2 className="mt-2 text-2xl font-semibold text-white">
              {meals.length > 0 ? "Meals logged today" : "No meals logged yet"}
            </h2>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setAddMealOpen(true)}>
            + Build meal
          </Button>
        </div>
        {meals.length > 0 ? (
          <div className="space-y-2">
            {meals.map((meal) => (
              <MealRow key={meal.id} meal={meal} onEdit={(m) => setEditMeal(m)} />
            ))}
          </div>
        ) : (
          <div className="rounded-[24px] border border-white/8 bg-white/5 py-10 text-center">
            <div className="text-3xl">🍽️</div>
            <p className="mt-3 text-sm text-white/50 font-medium">Build your first multi-item meal to track nutrition & budget</p>
            <Button className="mt-4" size="sm" onClick={() => setAddMealOpen(true)}>
              Build a meal
            </Button>
          </div>
        )}
      </section>

      {/* FAB */}
      <FloatingActionButton
        label="Build meal"
        className="fixed bottom-32 right-5 lg:bottom-8"
        onClick={() => setAddMealOpen(true)}
      />

      {/* Add Meal modal */}
      <Modal
        open={addMealOpen}
        onClose={() => setAddMealOpen(false)}
        title="Build a Meal"
      >
        <AddMealModal onClose={() => setAddMealOpen(false)} />
      </Modal>

      {/* Edit Meal modal */}
      {editMeal && (
        <Modal
          open={Boolean(editMeal)}
          onClose={() => setEditMeal(null)}
          title="Edit Meal"
        >
          <AddMealModal
            initialMeal={editMeal}
            onClose={() => setEditMeal(null)}
          />
        </Modal>
      )}
    </div>
  );
}
