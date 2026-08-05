/**
 * types/meal.ts
 *
 * Multi-Item Meal system types for NutriWallet.
 */

import type { Food, FoodMeasurement } from "@/types/food";

// ─── Meal Types ───────────────────────────────────────────────────────────────

export type MealType =
  | "Breakfast"
  | "Morning Snack"
  | "Lunch"
  | "Pre Workout"
  | "Post Workout"
  | "Evening Snack"
  | "Dinner"
  | "Late Night"
  | "Snack";

export const MEAL_TYPES: MealType[] = [
  "Breakfast",
  "Morning Snack",
  "Lunch",
  "Pre Workout",
  "Post Workout",
  "Evening Snack",
  "Dinner",
  "Late Night",
];

// ─── Nutrition Interface ──────────────────────────────────────────────────────

export interface CalculatedNutrition {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

// ─── Meal Item Interface ──────────────────────────────────────────────────────

export interface MealItem {
  id?: string;
  foodId: string;
  foodName: string;
  emoji?: string;
  category?: string;
  quantity: number;
  unit?: string;
  measurement?: Partial<FoodMeasurement>;
  calculatedWeight: number; // total grams
  pricePaid: number;        // INR cost
  nutrition: CalculatedNutrition;
}

// ─── Meal Log Interface ───────────────────────────────────────────────────────

export interface MealLog {
  id: string;
  userId: string;
  mealType: MealType;
  mealName?: string;
  date: string;        // "YYYY-MM-DD"
  time: string;        // "HH:MM"
  notes?: string;
  items: MealItem[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  totalFiber: number;
  totalCost: number;

  // Backward compatibility fields for legacy views
  food?: Partial<Food>;
  foodId?: string;
  weight: number;
  pricePaid: number;
  calculated: CalculatedNutrition;

  createdAt: string;
  updatedAt: string;
}

// ─── Daily Summary Interface ──────────────────────────────────────────────────

export interface DailySummary {
  date: string;
  mealsCount: number;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  totalFiber: number;
  totalCost: number;
  remainingCalories: number;
  remainingProtein: number;
  remainingCarbs: number;
  remainingFat: number;
  remainingFiber: number;
  remainingBudget: number;
  caloriesProgress: number;
  proteinProgress: number;
  carbsProgress: number;
  fatProgress: number;
  fiberProgress: number;
  budgetProgress: number;
}

// ─── API Input Types ──────────────────────────────────────────────────────────

export interface CreateMealInput {
  mealType: MealType;
  mealName?: string;
  date?: string;
  time?: string;
  notes?: string;
  items: Array<{
    foodId: string;
    foodName: string;
    emoji?: string;
    category?: string;
    quantity: number;
    unit?: string;
    measurement?: Partial<FoodMeasurement>;
    calculatedWeight: number;
    pricePaid: number;
    nutrition: CalculatedNutrition;
  }>;
}

export interface UpdateMealInput {
  mealType?: MealType;
  mealName?: string;
  date?: string;
  time?: string;
  notes?: string;
  items?: CreateMealInput["items"];
}

// ─── API Response Types ───────────────────────────────────────────────────────

export interface MealResponse {
  success: boolean;
  meal?: MealLog;
  message?: string;
  errors?: Record<string, string[]>;
}

export interface MealsResponse {
  success: boolean;
  meals?: MealLog[];
  total?: number;
  message?: string;
}

export interface DailySummaryResponse {
  success: boolean;
  summary?: DailySummary;
  meals?: MealLog[];
  message?: string;
}
