/**
 * lib/validations/meal.ts
 *
 * Zod schemas for Multi-Item Meal create and update.
 */

import { z } from "zod";

const mealTypes = [
  "Breakfast",
  "Morning Snack",
  "Lunch",
  "Pre Workout",
  "Post Workout",
  "Evening Snack",
  "Dinner",
  "Late Night",
  "Snack",
] as const;

// ISO date "YYYY-MM-DD"
const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
  .optional();

// "HH:MM"
const timeSchema = z
  .string()
  .regex(/^\d{2}:\d{2}$/, "Time must be in HH:MM format")
  .optional();

// Nutrition schema for meal items
const nutritionSchema = z.object({
  calories: z.number().min(0),
  protein: z.number().min(0),
  carbs: z.number().min(0),
  fat: z.number().min(0),
  fiber: z.number().min(0),
});

// Meal Item schema
export const mealItemSchema = z.object({
  foodId: z.string().min(1, "Food ID is required"),
  foodName: z.string().min(1, "Food name is required"),
  emoji: z.string().optional(),
  category: z.string().optional(),
  quantity: z.number().positive("Quantity must be greater than 0"),
  unit: z.string().optional(),
  measurement: z.record(z.unknown()).optional(),
  calculatedWeight: z.number().positive("Weight must be greater than 0"),
  pricePaid: z.number().min(0, "Price cannot be negative"),
  nutrition: nutritionSchema,
});

// ─── Create Meal Schema ───────────────────────────────────────────────────────

export const createMealSchema = z.object({
  mealType: z.string().min(1, "Meal type is required"),
  mealName: z.string().optional(),
  date: dateSchema,
  time: timeSchema,
  notes: z.string().max(500, "Notes must be at most 500 characters").optional(),
  items: z.array(mealItemSchema).min(1, "Meal must contain at least 1 food item"),
});

export type CreateMealSchema = z.infer<typeof createMealSchema>;

// ─── Update Meal Schema ───────────────────────────────────────────────────────

export const updateMealSchema = z.object({
  mealType: z.string().optional(),
  mealName: z.string().optional(),
  date: dateSchema,
  time: timeSchema,
  notes: z.string().max(500).optional(),
  items: z.array(mealItemSchema).min(1, "Meal must contain at least 1 food item").optional(),
});

export type UpdateMealSchema = z.infer<typeof updateMealSchema>;

// ─── Helper ───────────────────────────────────────────────────────────────────

export function formatZodErrors(error: z.ZodError): Record<string, string[]> {
  return error.flatten().fieldErrors as Record<string, string[]>;
}
