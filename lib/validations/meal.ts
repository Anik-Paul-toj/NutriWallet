/**
 * lib/validations/meal.ts
 *
 * Zod schemas for meal log create and update.
 */

import { z } from "zod";

const mealTypes = ["Breakfast", "Lunch", "Dinner", "Snack"] as const;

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

// ─── Create (form fields only — foodId is injected by the modal, not the form) ─

export const createMealFormSchema = z.object({
  weight: z.coerce
    .number({ required_error: "Weight is required" })
    .positive("Weight must be greater than 0")
    .max(5000, "Weight seems too high"),
  pricePaid: z.coerce
    .number({ required_error: "Price is required" })
    .min(0, "Price cannot be negative")
    .max(100_000, "Price seems too high"),
  mealType: z.enum(mealTypes, {
    required_error: "Meal type is required",
    invalid_type_error: "Invalid meal type",
  }),
  date: dateSchema,
  time: timeSchema,
  notes: z.string().max(500, "Notes must be at most 500 characters").optional(),
});

export type CreateMealFormSchema = z.infer<typeof createMealFormSchema>;

// ─── Create (full API schema — includes foodId for server validation) ─────────

export const createMealSchema = createMealFormSchema.extend({
  foodId: z
    .string({ required_error: "Food is required" })
    .min(1, "Food is required"),
});

// ─── Update ───────────────────────────────────────────────────────────────────

export const updateMealSchema = z.object({
  weight: z.coerce.number().positive().max(5000).optional(),
  pricePaid: z.coerce.number().min(0).max(100_000).optional(),
  mealType: z.enum(mealTypes).optional(),
  date: dateSchema,
  time: timeSchema,
  notes: z.string().max(500).optional(),
});

export type UpdateMealSchema = z.infer<typeof updateMealSchema>;

// ─── Helper ───────────────────────────────────────────────────────────────────

export function formatZodErrors(error: z.ZodError): Record<string, string[]> {
  return error.flatten().fieldErrors as Record<string, string[]>;
}
