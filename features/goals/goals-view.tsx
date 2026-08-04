"use client";

import { useEffect, useState, type InputHTMLAttributes } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/button";
import { GlassCard } from "@/components/glass-card";
import { Input } from "@/components/input";
import { ProgressBar } from "@/components/progress-bar";
import { useAuthStore } from "@/store/use-auth-store";
import { useMealStore, selectDailySummary } from "@/store/use-meal-store";
import { useDailySummary } from "@/hooks/use-meals";
import { useToast } from "@/providers/toast-provider";
import { todayDate } from "@/lib/nutrition";

const schema = z.object({
  calories: z.coerce.number().min(1200).max(5000),
  protein: z.coerce.number().min(40).max(400),
  budget: z.coerce.number().min(50).max(500000),
  water: z.coerce.number().min(0.5).max(10),
});

type GoalForm = z.infer<typeof schema>;

export function GoalsView() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const summary = useMealStore(selectDailySummary);
  const toast = useToast();

  useDailySummary(todayDate());

  const [saving, setSaving] = useState(false);

  const initialValues: GoalForm = {
    calories: user?.dailyGoals?.calories ?? 2400,
    protein: user?.dailyGoals?.protein ?? 160,
    budget: user?.monthlyBudget ?? 8000,
    water: user?.dailyGoals?.water ? user.dailyGoals.water / 1000 : 3,
  };

  const form = useForm<GoalForm>({
    resolver: zodResolver(schema),
    defaultValues: initialValues,
  });

  useEffect(() => {
    if (user) {
      form.reset({
        calories: user.dailyGoals?.calories ?? 2400,
        protein: user.dailyGoals?.protein ?? 160,
        budget: user.monthlyBudget ?? 8000,
        water: user.dailyGoals?.water ? user.dailyGoals.water / 1000 : 3,
      });
    }
  }, [user, form]);

  const handleSave = async (values: GoalForm) => {
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          monthlyBudget: values.budget,
          dailyGoals: {
            calories: values.calories,
            protein: values.protein,
            water: values.water,
          },
        }),
      });

      const data = await res.json();
      if (data.success && data.user) {
        setUser(data.user);
        toast.success("Nutrition & budget targets saved!", "Goals Saved");
      } else {
        toast.error(data.message ?? "Failed to update goals", "Error");
      }
    } catch (err) {
      toast.error("Network error saving goals", "Connection Error");
    } finally {
      setSaving(false);
    }
  };

  const currentValues = form.watch();

  const goalCards = [
    {
      label: "Calories",
      current: summary?.totalCalories ?? 0,
      target: user?.dailyGoals?.calories ?? 2400,
      unit: "kcal",
      tone: "violet" as const,
    },
    {
      label: "Protein",
      current: summary?.totalProtein ?? 0,
      target: user?.dailyGoals?.protein ?? 160,
      unit: "g",
      tone: "mint" as const,
    },
    {
      label: "Carbs",
      current: summary?.totalCarbs ?? 0,
      target: user?.dailyGoals?.carbs ?? 250,
      unit: "g",
      tone: "cyan" as const,
    },
    {
      label: "Fat",
      current: summary?.totalFat ?? 0,
      target: user?.dailyGoals?.fat ?? 65,
      unit: "g",
      tone: "amber" as const,
    },
    {
      label: "Fiber",
      current: summary?.totalFiber ?? 0,
      target: user?.dailyGoals?.fiber ?? 25,
      unit: "g",
      tone: "violet" as const,
    },
    {
      label: "Water",
      current: 0,
      target: user?.dailyGoals?.water ? user.dailyGoals.water / 1000 : 3,
      unit: "L",
      tone: "cyan" as const,
    },
  ];

  return (
    <div className="space-y-6 px-4 py-4 md:px-6 lg:px-8 lg:py-8">
      <div>
        <div className="text-xs uppercase tracking-[0.3em] text-white/55">Goals</div>
        <h1 className="mt-2 font-display text-4xl font-semibold text-white">
          Set nutrition and budget targets that actually fit together
        </h1>
      </div>

      <section className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <GlassCard className="space-y-4">
          <div className="text-xs uppercase tracking-[0.3em] text-white/55">Goal editor</div>
          <form className="grid gap-4 md:grid-cols-2" onSubmit={form.handleSubmit(handleSave)}>
            <Field label="Calories (kcal)" {...form.register("calories")} />
            <Field label="Protein (g)" {...form.register("protein")} />
            <Field label="Monthly budget (₹)" {...form.register("budget")} />
            <Field label="Water (L)" {...form.register("water")} />
            <div className="md:col-span-2 flex gap-3 pt-2">
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save goals"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  form.reset({
                    calories: user?.dailyGoals?.calories ?? 2400,
                    protein: user?.dailyGoals?.protein ?? 160,
                    budget: user?.monthlyBudget ?? 8000,
                    water: user?.dailyGoals?.water ? user.dailyGoals.water / 1000 : 3,
                  });
                  toast.info("Goal editor reset to current targets.", "Reset");
                }}
              >
                Reset
              </Button>
            </div>
          </form>
        </GlassCard>
        <GlassCard className="space-y-4">
          <div className="text-xs uppercase tracking-[0.3em] text-white/55">Projected impact</div>
          <div className="space-y-4">
            <ProgressBar value={summary?.totalCalories ?? 0} max={currentValues.calories || 2400} label="Calories" tone="violet" />
            <ProgressBar value={summary?.totalProtein ?? 0} max={currentValues.protein || 160} label="Protein" tone="mint" />
            <ProgressBar value={summary?.totalCost ?? 0} max={(currentValues.budget || 8000) / 30} label="Daily Budget" tone="amber" />
            <ProgressBar value={0} max={currentValues.water || 3} label="Hydration" tone="cyan" />
          </div>
          <p className="text-sm leading-6 text-white/70">
            NutriWallet uses these targets to rank the lowest-cost meals that complete your daily coverage.
          </p>
        </GlassCard>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {goalCards.map((goal) => (
          <GlassCard key={goal.label} className="space-y-4">
            <div className="flex items-center justify-between text-sm text-white/70">
              <span>{goal.label}</span>
              <span>
                {goal.current}
                {goal.unit} / {goal.target}
                {goal.unit}
              </span>
            </div>
            <ProgressBar value={goal.current} max={goal.target} tone={goal.tone} />
          </GlassCard>
        ))}
      </section>
    </div>
  );
}

function Field({ label, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="space-y-2 text-sm text-white/72">
      <span className="text-xs uppercase tracking-[0.25em] text-white/55">{label}</span>
      <Input {...props} />
    </label>
  );
}
