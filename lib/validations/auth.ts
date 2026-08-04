/**
 * lib/validations/auth.ts
 *
 * Zod schemas for auth, onboarding, and profile forms.
 */

import { z } from "zod";

// ─── Reusable field rules ─────────────────────────────────────────────────────

const nameSchema = z
  .string({ required_error: "Name is required" })
  .min(2, "Name must be at least 2 characters")
  .max(60, "Name must be at most 60 characters")
  .trim();

const emailSchema = z
  .string({ required_error: "Email is required" })
  .email("Please enter a valid email address")
  .toLowerCase()
  .trim();

const passwordSchema = z
  .string({ required_error: "Password is required" })
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[0-9]/, "Password must contain at least one number");

// ─── Register ─────────────────────────────────────────────────────────────────

export const registerSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string({ required_error: "Please confirm your password" }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type RegisterSchema = z.infer<typeof registerSchema>;

// ─── Login ────────────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string({ required_error: "Password is required" }).min(1, "Password is required"),
  rememberMe: z.boolean().optional().default(false),
});

export type LoginSchema = z.infer<typeof loginSchema>;

// ─── Forgot Password ──────────────────────────────────────────────────────────

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export type ForgotPasswordSchema = z.infer<typeof forgotPasswordSchema>;

// ─── Onboarding ───────────────────────────────────────────────────────────────

const positiveNumber = (label: string) =>
  z.coerce
    .number({ required_error: `${label} is required` })
    .positive(`${label} must be greater than 0`);

export const onboardingSchema = z.object({
  dailyGoals: z.object({
    calories: positiveNumber("Calories").max(10000, "Calories seems too high"),
    protein:  positiveNumber("Protein").max(1000,  "Protein seems too high"),
    carbs:    positiveNumber("Carbohydrates").max(2000, "Carbs seems too high"),
    fat:      positiveNumber("Fat").max(500,  "Fat seems too high"),
    fiber:    positiveNumber("Fiber").max(200, "Fiber seems too high"),
    water:    positiveNumber("Water (L)").max(20, "Water seems too high"),
  }),
  monthlyBudget: positiveNumber("Monthly budget").max(1_000_000, "Budget seems too high"),
  bodyInfo: z.object({
    currentWeight: z.coerce.number().positive("Must be positive").max(500).optional().or(z.literal(0).transform(() => undefined)),
    targetWeight:  z.coerce.number().positive("Must be positive").max(500).optional().or(z.literal(0).transform(() => undefined)),
    height:        z.coerce.number().positive("Must be positive").max(300).optional().or(z.literal(0).transform(() => undefined)),
  }),
});

export type OnboardingSchema = z.infer<typeof onboardingSchema>;

// ─── Profile update ───────────────────────────────────────────────────────────

export const profileUpdateSchema = z.object({
  name: nameSchema.optional(),
  dailyGoals: z.object({
    calories: z.coerce.number().positive().max(10000).optional(),
    protein:  z.coerce.number().positive().max(1000).optional(),
    carbs:    z.coerce.number().positive().max(2000).optional(),
    fat:      z.coerce.number().positive().max(500).optional(),
    fiber:    z.coerce.number().positive().max(200).optional(),
    water:    z.coerce.number().positive().max(20).optional(),
  }).optional(),
  monthlyBudget: z.coerce.number().positive().max(1_000_000).optional(),
  bodyInfo: z.object({
    currentWeight: z.coerce.number().positive().max(500).optional(),
    targetWeight:  z.coerce.number().positive().max(500).optional(),
    height:        z.coerce.number().positive().max(300).optional(),
  }).optional(),
});

export type ProfileUpdateSchema = z.infer<typeof profileUpdateSchema>;

// ─── Helper ───────────────────────────────────────────────────────────────────

export function formatZodErrors(error: z.ZodError): Record<string, string[]> {
  return error.flatten().fieldErrors as Record<string, string[]>;
}
