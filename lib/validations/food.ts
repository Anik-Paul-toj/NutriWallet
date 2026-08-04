/**
 * lib/validations/food.ts
 *
 * Zod schemas for food creation and updates.
 */

import { z } from "zod";

// ─── Reusable schemas ─────────────────────────────────────────────────────────

const foodCategories = [
  "Protein",
  "Grains",
  "Vegetables",
  "Fruits",
  "Dairy",
  "Nuts & Seeds",
  "Legumes",
  "Beverages",
  "Snacks",
  "Custom",
] as const;

const foodUnits = ["g", "ml", "piece", "cup", "tbsp", "tsp"] as const;

const nutritionPer100gSchema = z.object({
  calories: z.coerce
    .number({ required_error: "Calories are required" })
    .min(0, "Calories cannot be negative")
    .max(9000, "Calories per 100g seems too high"),
  protein: z.coerce
    .number({ required_error: "Protein is required" })
    .min(0, "Protein cannot be negative")
    .max(100, "Protein per 100g cannot exceed 100g"),
  carbs: z.coerce
    .number({ required_error: "Carbs are required" })
    .min(0, "Carbs cannot be negative")
    .max(100, "Carbs per 100g cannot exceed 100g"),
  fat: z.coerce
    .number({ required_error: "Fat is required" })
    .min(0, "Fat cannot be negative")
    .max(100, "Fat per 100g cannot exceed 100g"),
  fiber: z.coerce
    .number({ required_error: "Fiber is required" })
    .min(0, "Fiber cannot be negative")
    .max(100, "Fiber per 100g cannot exceed 100g"),
});

// ─── Create Food ──────────────────────────────────────────────────────────────

const servingOptionSchema = z.object({
  label: z.string().min(1).max(50).trim(),
  grams: z.coerce.number().positive().max(10000),
});

export const createFoodSchema = z.object({
  name: z
    .string({ required_error: "Food name is required" })
    .min(2, "Food name must be at least 2 characters")
    .max(100, "Food name must be at most 100 characters")
    .trim(),
  category: z.enum(foodCategories, {
    required_error: "Category is required",
    invalid_type_error: "Invalid category",
  }),
  unit: z.enum(foodUnits, {
    required_error: "Unit is required",
    invalid_type_error: "Invalid unit",
  }),
  displayUnit: z.string().max(20).trim().optional(),
  brand: z.string().max(50, "Brand name must be at most 50 characters").trim().optional(),
  emoji: z.string().max(10).trim().optional(),
  nutritionPer100g: nutritionPer100gSchema,
  defaultServing: z.coerce
    .number({ required_error: "Default serving is required" })
    .positive("Default serving must be positive")
    .max(10000, "Default serving seems too large"),
  servingOptions: z.array(servingOptionSchema).max(10).optional(),
  image: z.string().url("Invalid image URL").optional(),
  categoryColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Must be a valid hex color e.g. #7C5CFF")
    .optional(),
  trackCost: z.boolean().optional().default(true),
  favorite: z.boolean().optional().default(false),
});

export type CreateFoodSchema = z.infer<typeof createFoodSchema>;

// ─── Update Food ──────────────────────────────────────────────────────────────

export const updateFoodSchema = z.object({
  name: z
    .string()
    .min(2, "Food name must be at least 2 characters")
    .max(100, "Food name must be at most 100 characters")
    .trim()
    .optional(),
  category: z.enum(foodCategories).optional(),
  unit: z.enum(foodUnits).optional(),
  displayUnit: z.string().max(20).trim().optional(),
  brand: z.string().max(50, "Brand name must be at most 50 characters").trim().optional(),
  emoji: z.string().max(10).trim().optional(),
  nutritionPer100g: z
    .object({
      calories: z.coerce.number().min(0).max(9000).optional(),
      protein: z.coerce.number().min(0).max(100).optional(),
      carbs: z.coerce.number().min(0).max(100).optional(),
      fat: z.coerce.number().min(0).max(100).optional(),
      fiber: z.coerce.number().min(0).max(100).optional(),
    })
    .optional(),
  defaultServing: z.coerce.number().positive().max(10000).optional(),
  servingOptions: z.array(z.object({
    label: z.string().min(1).max(50).trim(),
    grams: z.coerce.number().positive().max(10000),
  })).max(10).optional(),
  image: z.string().url("Invalid image URL").optional(),
  categoryColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Must be a valid hex color e.g. #7C5CFF")
    .optional(),
  trackCost: z.boolean().optional(),
  favorite: z.boolean().optional(),
});

export type UpdateFoodSchema = z.infer<typeof updateFoodSchema>;

// ─── Helper ───────────────────────────────────────────────────────────────────

export function formatZodErrors(error: z.ZodError): Record<string, string[]> {
  return error.flatten().fieldErrors as Record<string, string[]>;
}
