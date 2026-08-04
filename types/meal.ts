/**
 * types/meal.ts
 *
 * Types for the Meal Logging System.
 */

import type { Food } from "@/types/food";

// ─── Enums ────────────────────────────────────────────────────────────────────

export type MealType = "Breakfast" | "Lunch" | "Dinner" | "Snack";

export const MEAL_TYPES: MealType[] = ["Breakfast", "Lunch", "Dinner", "Snack"];

// ─── Calculated nutrition (derived, stored for query performance) ─────────────

export interface CalculatedNutrition {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

// ─── Meal Log (single logged meal entry) ─────────────────────────────────────

export interface MealLog {
  id: string;
  userId: string;
  food: Food;          // populated Food document
  foodId: string;      // raw reference id
  weight: number;      // grams
  pricePaid: number;   // INR
  mealType: MealType;
  date: string;        // ISO date string "YYYY-MM-DD"
  time: string;        // "HH:MM"
  calculated: CalculatedNutrition;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Daily Summary ────────────────────────────────────────────────────────────

export interface DailySummary {
  date: string;
  mealsCount: number;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  totalFiber: number;
  totalCost: number;
  // vs user goals
  remainingCalories: number;
  remainingProtein: number;
  remainingCarbs: number;
  remainingFat: number;
  remainingFiber: number;
  remainingBudget: number;
  // progress percentages (0–100)
  caloriesProgress: number;
  proteinProgress: number;
  carbsProgress: number;
  fatProgress: number;
  fiberProgress: number;
  budgetProgress: number;
}

// ─── API Input Types ──────────────────────────────────────────────────────────

export interface CreateMealInput {
  foodId: string;
  weight: number;
  pricePaid: number;
  mealType: MealType;
  date?: string;   // defaults to today
  time?: string;   // defaults to now
  notes?: string;
}

export interface UpdateMealInput {
  weight?: number;
  pricePaid?: number;
  mealType?: MealType;
  date?: string;
  time?: string;
  notes?: string;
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
