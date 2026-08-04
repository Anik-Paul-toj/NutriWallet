/**
 * lib/nutrition.ts
 *
 * Pure, memoizable nutrition & intelligent measurement conversion utilities.
 * Safe to use on both client and server.
 */

import type { Food, FoodMeasurement, NutritionPer100g } from "@/types/food";
import type { CalculatedNutrition, DailySummary, MealLog } from "@/types/meal";
import type { DailyGoals } from "@/types/auth";

// ─── Measurement Conversion ──────────────────────────────────────────────────

/**
 * Converts any non-weight quantity into total equivalent grams (or ml).
 *
 * Examples:
 *   2 Eggs (50g avg) -> 100g
 *   2 Bananas (120g avg) -> 240g
 *   3 Slices Bread (30g avg) -> 90g
 *   1 Bowl Chicken Biryani (300g avg) -> 300g
 */
export function convertMeasurementToGrams(
  quantity: number,
  measurement?: FoodMeasurement,
  fallbackUnit?: string,
  defaultServing: number = 100,
): number {
  if (quantity <= 0) return 0;

  const mType = (measurement?.type || fallbackUnit || "grams").toLowerCase();

  // If already weight or volume in grams/ml
  if (mType === "grams" || mType === "g" || mType === "ml") {
    return quantity;
  }

  // Use averageWeight from measurement object if provided
  if (measurement?.averageWeight && measurement.averageWeight > 0) {
    return Math.round(quantity * measurement.averageWeight * 10) / 10;
  }

  // Default portion weights by unit type if averageWeight is missing
  const defaultWeights: Record<string, number> = {
    piece: defaultServing > 0 && defaultServing < 500 ? defaultServing : 50,
    slice: 30,
    cup: 150,
    bowl: 250,
    plate: 350,
    packet: 70,
    tablespoon: 15,
    tbsp: 15,
    teaspoon: 5,
    tsp: 5,
  };

  const avgW = defaultWeights[mType] || defaultServing || 100;
  return Math.round(quantity * avgW * 10) / 10;
}

/**
 * Calculates serving weight in grams for a given Food object and user quantity.
 */
export function calculateServingWeight(quantity: number, food: Partial<Food>): number {
  return convertMeasurementToGrams(
    quantity,
    food.measurement,
    food.unit,
    food.defaultServing ?? 100,
  );
}

/**
 * Calculates estimated food cost based on price paid or rate per 100g.
 */
export function calculateFoodCost(pricePaid: number, weightInGrams: number): number {
  if (pricePaid > 0) return Math.round(pricePaid * 100) / 100;
  return 0;
}

// ─── Core Nutrition formula ────────────────────────────────────────────────────

/**
 * Calculates nutrition for a given weight of food.
 *
 * Formula: (nutrient_per_100g × weight_g) / 100
 */
export function calculateNutrition(
  per100g: NutritionPer100g,
  weightGrams: number,
): CalculatedNutrition {
  const factor = weightGrams / 100;
  return {
    calories: round2(per100g.calories * factor),
    protein:  round2(per100g.protein  * factor),
    carbs:    round2(per100g.carbs    * factor),
    fat:      round2(per100g.fat      * factor),
    fiber:    round2(per100g.fiber    * factor),
  };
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
      calories: acc.calories + meal.calculated.calories,
      protein:  acc.protein  + meal.calculated.protein,
      carbs:    acc.carbs    + meal.calculated.carbs,
      fat:      acc.fat      + meal.calculated.fat,
      fiber:    acc.fiber    + meal.calculated.fiber,
      cost:     acc.cost     + meal.pricePaid,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, cost: 0 },
  );

  const waterGoalMl = goals.water ?? 2500;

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
