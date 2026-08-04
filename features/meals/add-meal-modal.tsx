"use client";

/**
 * features/meals/add-meal-modal.tsx
 *
 * Add Meal flow:
 *   1. Search food database
 *   2. Select food → auto-populate nutrition preview
 *   3. Enter weight (g) → live nutrition recalculation
 *   4. Enter price paid (₹)
 *   5. Choose meal type + optional time
 *   6. Save → API call → Zustand update → dashboard refreshes
 */

import { useState, useMemo } from "react";
import { useForm } from "react-hook-form";import { zodResolver } from "@hookform/resolvers/zod";
import {
  Check, ChevronDown, Loader2, Search, X, ArrowLeft,
} from "lucide-react";

import { Button } from "@/components/button";
import { Input } from "@/components/input";
import { GlassCard } from "@/components/glass-card";
import { useFoodSearch } from "@/hooks/use-foods";
import { useMealMutations } from "@/hooks/use-meals";
import { createMealFormSchema, type CreateMealFormSchema } from "@/lib/validations/meal";
import { previewNutrition, currentTime, todayDate } from "@/lib/nutrition";
import { MEAL_TYPES } from "@/types/meal";
import type { Food } from "@/types/food";

// ─── Nutrition preview tile ───────────────────────────────────────────────────

function NutriTile({
  label, value, unit, accent,
}: {
  label: string; value: number; unit: string;
  accent?: "violet" | "cyan" | "mint" | "amber";
}) {
  const colors = {
    violet: "text-violet-300",
    cyan:   "text-cyan-300",
    mint:   "text-emerald-300",
    amber:  "text-amber-300",
  };
  const color = accent ? colors[accent] : "text-white";
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-white/10 bg-white/5 px-3 py-3 text-center">
      <span className="text-[10px] uppercase tracking-[0.2em] text-white/45">{label}</span>
      <span className={`text-base font-semibold ${color}`}>
        {value < 0.1 && value > 0 ? "<0.1" : value % 1 === 0 ? value : value.toFixed(1)}
      </span>
      <span className="text-[10px] text-white/40">{unit}</span>
    </div>
  );
}

// ─── Food search step ─────────────────────────────────────────────────────────

function FoodSearchStep({
  onSelect,
}: {
  onSelect: (food: Food) => void;
}) {
  const { results, isSearching, query, setQuery, debouncedQuery } = useFoodSearch(250);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-semibold text-white">Search food</h2>
        <p className="mt-1 text-sm text-white/55">
          Start typing to find from the master database
        </p>
      </div>

      {/* Search input */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
        <Input
          autoFocus
          type="search"
          placeholder="Chicken, Rice, Paneer, Banana…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-10 pr-10"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Results */}
      <div className="space-y-2 pr-1">
        {isSearching ? (
          <div className="flex items-center justify-center py-8 text-white/40">
            <Loader2 size={18} className="animate-spin mr-2" /> Searching…
          </div>
        ) : debouncedQuery && results.length === 0 ? (
          <div className="py-8 text-center text-sm text-white/45">
            No foods found for &ldquo;{debouncedQuery}&rdquo;
          </div>
        ) : results.length > 0 ? (
          results.map((food) => (
            <div
              key={food.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelect(food)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onSelect(food); }}
              className="flex cursor-pointer items-center gap-3 rounded-2xl border border-white/8 bg-white/5 p-3 transition hover:bg-white/10 hover:border-white/15"
            >
              <span className="text-2xl">{food.emoji ?? "🍽️"}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-white">{food.name}</div>
                <div className="text-xs text-white/45">
                  {food.category}
                  {food.brand ? ` · ${food.brand}` : ""}
                  {" · "}
                  {food.nutritionPer100g.calories} kcal / 100{food.unit}
                </div>
              </div>
              <span className="shrink-0 text-xs text-white/35">
                {food.nutritionPer100g.protein}g protein
              </span>
            </div>
          ))
        ) : (
          <div className="py-8 text-center text-sm text-white/35">
            Type to search 12+ foods in the database
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main modal content ───────────────────────────────────────────────────────

interface AddMealModalProps {
  onClose: () => void;
}

export function AddMealModal({ onClose }: AddMealModalProps) {
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const { createMeal } = useMealMutations();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreateMealFormSchema>({
    resolver: zodResolver(createMealFormSchema),
    defaultValues: {
      weight: undefined,
      pricePaid: 0,
      mealType: "Breakfast",
      date: todayDate(),
      time: currentTime(),
    },
  });

  const weightValue = watch("weight");

  // Live nutrition preview — recalculates on every weight keystroke
  const preview = useMemo(
    () => previewNutrition(selectedFood?.nutritionPer100g, Number(weightValue) || 0),
    [selectedFood, weightValue],
  );

  function handleFoodSelect(food: Food) {
    setSelectedFood(food);
  }

  async function onSubmit(data: CreateMealFormSchema) {
    if (!selectedFood) return;
    setServerError(null);
    try {
      await createMeal.mutateAsync({ ...data, foodId: selectedFood.id });
      onClose();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Failed to log meal");
    }
  }

  // ── Step 1: Food search ──────────────────────────────────────────────────

  if (!selectedFood) {
    return (
      <div className="space-y-2">
        <FoodSearchStep onSelect={handleFoodSelect} />
        <div className="pt-2 flex justify-end">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        </div>
      </div>
    );
  }

  // ── Step 2: Weight + price + meal type ───────────────────────────────────

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">

      {/* Selected food header */}
      <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
        <span className="text-3xl">{selectedFood.emoji ?? "🍽️"}</span>
        <div className="flex-1 min-w-0">
          <div className="truncate font-semibold text-white">{selectedFood.name}</div>
          <div className="text-xs text-white/50">
            {selectedFood.category}
            {selectedFood.brand ? ` · ${selectedFood.brand}` : ""}
            {" · "}
            {selectedFood.nutritionPer100g.calories} kcal / 100{selectedFood.unit}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSelectedFood(null)}
          className="flex items-center gap-1 text-xs text-violet-400 hover:text-violet-300 transition-colors"
        >
          <ArrowLeft size={13} /> Change
        </button>
      </div>

      {/* Weight + Price */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-white/70">
            Weight ({selectedFood.unit === "ml" ? "ml" : "g"}) *
          </label>
          <Input
            type="number"
            step="1"
            placeholder={`e.g. ${selectedFood.defaultServing}`}
            autoFocus
            {...register("weight")}
          />
          {errors.weight && (
            <p className="text-xs text-rose-400">{errors.weight.message}</p>
          )}
              {selectedFood.servingOptions && selectedFood.servingOptions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedFood.servingOptions.map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setValue("weight", opt.grams, { shouldValidate: true })}
                      className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-white/60 transition hover:bg-white/10 hover:text-white/80"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-white/70">Price Paid (₹) *</label>
          <Input
            type="number"
            step="0.50"
            placeholder="e.g. 45"
            {...register("pricePaid")}
          />
          {errors.pricePaid && (
            <p className="text-xs text-rose-400">{errors.pricePaid.message}</p>
          )}
        </div>
      </div>

      {/* Meal type + time */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-white/70">Meal type *</label>
          <div className="relative">
            <select
              {...register("mealType")}
              className="nw-input h-11 w-full appearance-none rounded-full px-4 pr-8 text-sm bg-[#161622] text-white"
            >
              {MEAL_TYPES.map((t) => (
                <option key={t} value={t} className="bg-[#161622] text-white py-2">
                  {t}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
          </div>
          {errors.mealType && (
            <p className="text-xs text-rose-400">{errors.mealType.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-white/70">Time</label>
          <Input type="time" {...register("time")} />
        </div>
      </div>

      {/* Live nutrition preview */}
      {Number(weightValue) > 0 && (
        <div className="space-y-2">
          <div className="text-xs uppercase tracking-[0.3em] text-white/50">
            Nutrition for {weightValue}{selectedFood.unit === "ml" ? "ml" : "g"}
          </div>
          <div className="grid grid-cols-5 gap-2">
            <NutriTile label="Cal"     value={preview.calories} unit="kcal"  accent="violet" />
            <NutriTile label="Protein" value={preview.protein}  unit="g"     accent="mint" />
            <NutriTile label="Carbs"   value={preview.carbs}    unit="g"     accent="cyan" />
            <NutriTile label="Fat"     value={preview.fat}      unit="g"     accent="amber" />
            <NutriTile label="Fiber"   value={preview.fiber}    unit="g" />
          </div>
        </div>
      )}

      {/* Optional notes */}
      <div className="space-y-1.5">
        <label className="text-sm font-medium text-white/70">Notes (optional)</label>
        <Input placeholder="e.g. post-workout, homemade" {...register("notes")} />
      </div>

      {serverError && (
        <div role="alert" className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {serverError}
        </div>
      )}

      <div className="flex justify-end gap-3 pt-1">
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        <Button
          type="submit"
          disabled={createMeal.isPending || !selectedFood}
          leadingIcon={
            createMeal.isPending
              ? <Loader2 size={15} className="animate-spin" />
              : <Check size={15} />
          }
        >
          {createMeal.isPending ? "Saving…" : "Log meal"}
        </Button>
      </div>
    </form>
  );
}
