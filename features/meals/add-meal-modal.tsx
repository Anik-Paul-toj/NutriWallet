"use client";

/**
 * features/meals/add-meal-modal.tsx
 *
 * Production-quality mobile & desktop Add Meal experience:
 *   - Fixed Header
 *   - Scrollable Form Body (overflow-y-auto)
 *   - Sticky Bottom Summary Bar with live Calories, Protein, Cost & Save Meal action
 *   - Framer Motion real-time spring animations & haptic visual feedback
 */

import { useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check, ChevronDown, Loader2, Search, X, ArrowLeft, Sparkles,
} from "lucide-react";

import { Button } from "@/components/button";
import { Input } from "@/components/input";
import { MeasurementInput } from "@/components/measurement-input";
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
    <div className="flex flex-col gap-1 rounded-2xl border border-white/10 bg-white/5 px-2.5 py-2.5 text-center">
      <span className="text-[9px] uppercase tracking-[0.2em] text-white/45">{label}</span>
      <span className={`text-sm font-semibold ${color}`}>
        {value < 0.1 && value > 0 ? "<0.1" : value % 1 === 0 ? value : value.toFixed(1)}
      </span>
      <span className="text-[9px] text-white/40">{unit}</span>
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
    <div className="space-y-4 p-4">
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
          placeholder="Chicken, Rice, Paneer, Banana, Egg, Milk, Biryani…"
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
      <div className="space-y-2 pr-1 max-h-80 overflow-y-auto custom-scrollbar">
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
            <motion.div
              key={food.id}
              whileTap={{ scale: 0.98 }}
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
            </motion.div>
          ))
        ) : (
          <div className="py-8 text-center text-sm text-white/35">
            Type to search 130+ foods in the master database
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main modal content ───────────────────────────────────────────────────────

interface AddMealModalProps {
  onClose: () => void;
  initialFood?: Food | null;
}

export function AddMealModal({ onClose, initialFood = null }: AddMealModalProps) {
  const [selectedFood, setSelectedFood] = useState<Food | null>(initialFood);
  const [quantity, setQuantity] = useState<number | undefined>(undefined);
  const [serverError, setServerError] = useState<string | null>(null);
  const { createMeal } = useMealMutations();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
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
  const pricePaidValue = watch("pricePaid");

  // Live nutrition preview recalculates automatically
  const preview = useMemo(
    () => previewNutrition(selectedFood?.nutritionPer100g, Number(weightValue) || 0),
    [selectedFood, weightValue],
  );

  function handleFoodSelect(food: Food) {
    setSelectedFood(food);
    setQuantity(undefined);
  }

  function handleMeasurementChange(newQty: number, calculatedGrams: number) {
    setQuantity(newQty);
    setValue("weight", calculatedGrams, { shouldValidate: true });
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

  if (!selectedFood) {
    return (
      <div className="space-y-2">
        <FoodSearchStep onSelect={handleFoodSelect} />
        <div className="p-4 pt-0 flex justify-end">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="relative flex flex-col max-h-[90vh] sm:max-h-[85vh]">

      {/* ── Fixed Header ── */}
      <div className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-white/10 bg-[#12121c]/95 p-4 backdrop-blur-xl rounded-t-3xl">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-3xl shrink-0">{selectedFood.emoji ?? "🍽️"}</span>
          <div className="min-w-0">
            <div className="truncate font-semibold text-white text-base">{selectedFood.name}</div>
            <div className="text-xs text-white/50 truncate">
              {selectedFood.category}
              {selectedFood.brand ? ` · ${selectedFood.brand}` : ""}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSelectedFood(null)}
            className="flex items-center gap-1 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-300 transition hover:bg-violet-500/20"
          >
            <ArrowLeft size={13} /> Change
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-white/40 hover:bg-white/10 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* ── Scrollable Form Body ── */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5 custom-scrollbar max-h-[calc(90vh-160px)] sm:max-h-[480px]">

        {/* Intelligent Measurement Input + Price Paid */}
        <div className="grid gap-4 sm:grid-cols-2">
          <MeasurementInput
            food={selectedFood}
            value={quantity}
            onChange={handleMeasurementChange}
          />

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-white/80">Price Paid (₹) *</label>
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
            <label className="text-sm font-medium text-white/80">Meal type *</label>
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
            <label className="text-sm font-medium text-white/80">Time</label>
            <Input type="time" {...register("time")} />
          </div>
        </div>

        {/* Live Detailed Nutrition Preview */}
        {Number(weightValue) > 0 && (
          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.25em] text-white/45">
              Nutrition Breakdown ({weightValue}g)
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
          <label className="text-sm font-medium text-white/80">Notes (optional)</label>
          <Input placeholder="e.g. post-workout, homemade" {...register("notes")} />
        </div>

        {serverError && (
          <div role="alert" className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            {serverError}
          </div>
        )}
      </div>

      {/* ── Sticky Bottom Action & Summary Bar ── */}
      <div className="sticky bottom-0 z-20 flex items-center justify-between gap-3 border-t border-white/15 bg-[#12121c]/95 p-4 backdrop-blur-2xl rounded-b-3xl shadow-2xl pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
        {/* Left Side: Real-time Live Metrics */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex flex-col">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-white/40">Calories</span>
            <AnimatePresence mode="wait">
              <motion.span
                key={preview.calories}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                className="font-display text-base font-bold text-violet-300"
              >
                {preview.calories} <span className="text-[10px] font-normal text-white/50">kcal</span>
              </motion.span>
            </AnimatePresence>
          </div>

          <div className="h-7 w-[1px] bg-white/10" />

          <div className="flex flex-col">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-white/40">Protein</span>
            <AnimatePresence mode="wait">
              <motion.span
                key={preview.protein}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                className="font-display text-base font-bold text-emerald-300"
              >
                {preview.protein} <span className="text-[10px] font-normal text-white/50">g</span>
              </motion.span>
            </AnimatePresence>
          </div>

          <div className="h-7 w-[1px] bg-white/10" />

          <div className="flex flex-col">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-white/40">Cost</span>
            <span className="font-display text-base font-bold text-amber-300">
              ₹{pricePaidValue || 0}
            </span>
          </div>
        </div>

        {/* Right Side: Primary Save Button */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.96 }}
          type="submit"
          disabled={createMeal.isPending || !selectedFood}
          className="flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-cyan-400 px-6 font-display text-sm font-semibold text-white shadow-glow transition-all hover:opacity-95 disabled:opacity-50"
        >
          {createMeal.isPending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Check size={16} />
          )}
          <span>{createMeal.isPending ? "Saving…" : "Save Meal"}</span>
        </motion.button>
      </div>

    </form>
  );
}
