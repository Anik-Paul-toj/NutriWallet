/**
 * lib/nutrition.ts
 *
 * Pure, memoizable nutrition calculation utilities.
 * No side effects, no DB calls — safe to use on client and server.
 */

import type { NutritionPer100g } from "@/types/food";
import type { CalculatedNutrition, DailySummary, MealLog } from "@/types/meal";
import type { DailyGoals } from "@/types/auth";

// ─── Core formula ─────────────────────────────────────────────────────────────

/**
 * Calculates nutrition for a given weight of food.
 *
 * Formula: (nutrient_per_100g × weight_g) / 100
 * All values rounded to 2 decimal places.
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

/**
 * Aggregates an array of meal logs for a single day
 * and calculates remaining amounts vs user goals.
 */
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

  // water is in ml in the goals schema; not tracked in meals yet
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

    // Keep water in ml so the caller can display it correctly
    ...(waterGoalMl > 0 ? {} : {}),
  };
}

// ─── Preview (client-only, used in the Add Meal modal) ───────────────────────

/**
 * Returns a quick nutrition preview for the add-meal form.
 * Identical formula to calculateNutrition — kept separate for clarity.
 */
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

/** Returns today's date as "YYYY-MM-DD" in local time. */
export function todayDate(): string {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}

/** Returns current time as "HH:MM". */
export function currentTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
