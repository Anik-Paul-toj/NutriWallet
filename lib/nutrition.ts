/**
 * lib/nutrition.ts
 *
 * Core calculations for calories, macros, unit conversions, food costs, and daily summary.
 * Single source of truth for nutrition derivation across NutriWallet.
 */

import type { Food, FoodMeasurement, FoodCategory, FoodUnit } from "@/types/food";
import type { MealLog, CalculatedNutrition, DailySummary } from "@/types/meal";
import type { DailyGoals } from "@/types/auth";

// ─── Nutrition per 100g structure ─────────────────────────────────────────────

export interface NutritionPer100g {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

// ─── Single-food weight calculation ──────────────────────────────────────────

export function calculateNutrition(
  per100g: NutritionPer100g,
  weightGrams: number,
): CalculatedNutrition {
  const factor = Math.max(0, weightGrams) / 100;
  return {
    calories: Math.round(per100g.calories * factor),
    protein:  round2(per100g.protein * factor),
    carbs:    round2(per100g.carbs   * factor),
    fat:      round2(per100g.fat     * factor),
    fiber:    round2(per100g.fiber   * factor),
  };
}

// ─── Intelligent Measurement System helper ───────────────────────────────────

export function convertMeasurementToGrams(
  quantity: number,
  measurement: Partial<FoodMeasurement> | undefined,
  unit: string | undefined,
  defaultServing: number = 100,
): number {
  if (quantity <= 0) return 0;

  const mType = (measurement?.type || unit || "grams").toLowerCase();

  if (mType === "grams" || mType === "g" || mType === "ml") {
    return Math.round(quantity);
  }

  // Check custom portion options first if available
  if (measurement?.portionOptions && measurement.portionOptions.length > 0) {
    const matched = measurement.portionOptions.find((opt) => typeof opt !== "number" && opt.grams > 0);
    if (matched && typeof matched !== "number") {
      return Math.round(matched.grams * quantity);
    }
  }

  // Check averageWeight defined on measurement
  if (measurement?.averageWeight && measurement.averageWeight > 0) {
    return Math.round(measurement.averageWeight * quantity);
  }

  // Smart unit weight fallbacks
  const unitWeights: Record<string, number> = {
    piece: 50,
    slice: 30,
    cup: 150,
    bowl: 250,
    plate: 350,
    packet: 100,
    tablespoon: 15,
    tbsp: 15,
    teaspoon: 5,
    tsp: 5,
  };

  const avg = unitWeights[mType] || defaultServing || 50;
  return Math.round(avg * quantity);
}

export function calculateFoodCost(food: any, weightGrams: number): number {
  if (!food || weightGrams <= 0) return 0;
  if (food.pricePer100g && food.pricePer100g > 0) {
    return round2((food.pricePer100g * weightGrams) / 100);
  }
  if (food.pricePerServing && food.pricePerServing > 0 && food.defaultServing) {
    return round2((food.pricePerServing * weightGrams) / food.defaultServing);
  }
  return 0;
}

// ─── Daily summary builder ────────────────────────────────────────────────────

export function buildDailySummary(
  meals: MealLog[],
  goals: DailyGoals,
  dailyBudget: number,
  date: string,
): DailySummary {
  const totals = meals.reduce(
    (acc, meal) => ({
      calories: acc.calories + (meal.totalCalories ?? meal.calculated?.calories ?? 0),
      protein:  acc.protein  + (meal.totalProtein  ?? meal.calculated?.protein  ?? 0),
      carbs:    acc.carbs    + (meal.totalCarbs    ?? meal.calculated?.carbs    ?? 0),
      fat:      acc.fat      + (meal.totalFat      ?? meal.calculated?.fat      ?? 0),
      fiber:    acc.fiber    + (meal.totalFiber    ?? meal.calculated?.fiber    ?? 0),
      cost:     acc.cost     + (meal.totalCost     ?? meal.pricePaid            ?? 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, cost: 0 },
  );

  return {
    date,
    mealsCount: meals.length,

    totalCalories: round2(totals.calories),
    totalProtein:  round2(totals.protein),
    totalCarbs:    round2(totals.carbs),
    totalFat:      round2(totals.fat),
    totalFiber:    round2(totals.fiber),
    totalCost:     round2(totals.cost),

    remainingCalories: round2(Math.max(0, goals.calories - totals.calories)),
    remainingProtein:  round2(Math.max(0, goals.protein  - totals.protein)),
    remainingCarbs:    round2(Math.max(0, goals.carbs    - totals.carbs)),
    remainingFat:      round2(Math.max(0, goals.fat      - totals.fat)),
    remainingFiber:    round2(Math.max(0, goals.fiber    - totals.fiber)),
    remainingBudget:   round2(Math.max(0, dailyBudget    - totals.cost)),

    caloriesProgress: progressPercent(totals.calories, goals.calories),
    proteinProgress:  progressPercent(totals.protein,  goals.protein),
    carbsProgress:    progressPercent(totals.carbs,    goals.carbs),
    fatProgress:      progressPercent(totals.fat,      goals.fat),
    fiberProgress:    progressPercent(totals.fiber,    goals.fiber),
    budgetProgress:   progressPercent(totals.cost,     dailyBudget),
  };
}

// ─── Preview (client-only, used in forms) ──────────────────────────────────────

export function previewNutrition(
  per100g: NutritionPer100g | undefined,
  weightGrams: number,
): CalculatedNutrition {
  if (!per100g || weightGrams <= 0) {
    return { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };
  }
  return calculateNutrition(per100g, weightGrams);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function progressPercent(current: number, goal: number): number {
  if (goal <= 0) return 0;
  return Math.min(100, round2((current / goal) * 100));
}

export function todayDate(): string {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}

export function currentTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
