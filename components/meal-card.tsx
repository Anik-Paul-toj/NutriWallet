"use client";

import { Flame, Coins, Sparkles } from "lucide-react";
import { GlassCard } from "@/components/glass-card";
import { Button } from "@/components/button";
import { cn } from "@/lib/utils";
import type { Meal } from "@/types/nutrition";

type MealCardProps = {
  meal: Meal;
  onQuickAdd?: (meal: Meal) => void;
  onOpen?: (meal: Meal) => void;
};

export function MealCard({ meal, onQuickAdd, onOpen }: MealCardProps) {
  return (
    <GlassCard interactive className="overflow-hidden p-0">
      {/* Use a div instead of button to avoid nested <button> invalid HTML */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpen?.(meal)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onOpen?.(meal); }}
        className="block w-full cursor-pointer text-left"
      >
        <div className={cn("h-28 bg-gradient-to-br", meal.color)} />
        <div className="space-y-4 p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-[0.3em] text-white/50">{meal.mealType}</div>
              <h3 className="mt-2 text-lg font-semibold text-white">{meal.name}</h3>
            </div>
            <div className="rounded-full border border-white/10 bg-white/8 px-3 py-1 text-xs font-medium text-white/80">
              {meal.efficiency}% efficient
            </div>
          </div>
          <p className="text-sm leading-6 text-white/70">{meal.description}</p>
          <div className="grid grid-cols-3 gap-2 text-xs text-white/70">
            <div className="rounded-2xl bg-white/7 p-3">
              <Flame className="mb-2 h-4 w-4 text-cyan-300" />{meal.calories} kcal
            </div>
            <div className="rounded-2xl bg-white/7 p-3">
              <Sparkles className="mb-2 h-4 w-4 text-emerald-300" />{meal.protein}g protein
            </div>
            <div className="rounded-2xl bg-white/7 p-3">
              <Coins className="mb-2 h-4 w-4 text-amber-300" />₹{meal.cost}
            </div>
          </div>
          {onQuickAdd ? (
            <Button
              variant="secondary"
              className="w-full"
              onClick={(e) => { e.stopPropagation(); onQuickAdd(meal); }}
            >
              Quick add
            </Button>
          ) : null}
        </div>
      </div>
    </GlassCard>
  );
}
