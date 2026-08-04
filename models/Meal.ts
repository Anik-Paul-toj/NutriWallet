/**
 * models/Meal.ts
 *
 * Mongoose Meal schema.
 * Nutrition is calculated server-side on every save using the referenced
 * Food's nutritionPer100g values — the client never sends nutrition fields.
 */

import mongoose, { type Document, type Model, Schema } from "mongoose";
import type { MealType, CalculatedNutrition } from "@/types/meal";

// ─── Document interface ───────────────────────────────────────────────────────

export interface IMeal extends Document {
  userId: mongoose.Types.ObjectId;
  foodId: mongoose.Types.ObjectId;
  weight: number;       // grams
  pricePaid: number;    // INR
  mealType: MealType;
  date: string;         // "YYYY-MM-DD" — stored as string for fast daily queries
  time: string;         // "HH:MM"
  calculated: CalculatedNutrition;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Sub-schema ───────────────────────────────────────────────────────────────

const calculatedSchema = new Schema<CalculatedNutrition>(
  {
    calories: { type: Number, required: true, min: 0 },
    protein:  { type: Number, required: true, min: 0 },
    carbs:    { type: Number, required: true, min: 0 },
    fat:      { type: Number, required: true, min: 0 },
    fiber:    { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

// ─── Main schema ──────────────────────────────────────────────────────────────

const mealSchema = new Schema<IMeal>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User is required"],
    },
    foodId: {
      type: Schema.Types.ObjectId,
      ref: "Food",
      required: [true, "Food is required"],
    },
    weight: {
      type: Number,
      required: [true, "Weight is required"],
      min: [0.1, "Weight must be greater than 0"],
      max: [5000, "Weight seems too high"],
    },
    pricePaid: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
      max: [100_000, "Price seems too high"],
    },
    mealType: {
      type: String,
      required: [true, "Meal type is required"],
      enum: ["Breakfast", "Lunch", "Dinner", "Snack"],
    },
    date: {
      type: String,
      required: [true, "Date is required"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"],
    },
    time: {
      type: String,
      required: [true, "Time is required"],
      match: [/^\d{2}:\d{2}$/, "Time must be HH:MM"],
    },
    calculated: {
      type: calculatedSchema,
      required: [true, "Calculated nutrition is required"],
    },
    notes: {
      type: String,
      maxlength: [500, "Notes must be at most 500 characters"],
      trim: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        ret["id"] = (ret["_id"] as { toString(): string }).toString();
        delete ret["_id"];
        delete ret["__v"];
        ret["userId"] = (ret["userId"] as { toString(): string }).toString();
        ret["foodId"] = (ret["foodId"] as { toString(): string }).toString();
        return ret;
      },
    },
  },
);

// ─── Indexes ──────────────────────────────────────────────────────────────────

// Primary query pattern: all meals for a user on a specific date
mealSchema.index({ userId: 1, date: 1 });
// For listing a user's full history (newest first)
mealSchema.index({ userId: 1, createdAt: -1 });
// For per-food analytics later
mealSchema.index({ foodId: 1 });

// ─── Model (singleton guard) ──────────────────────────────────────────────────

if (process.env.NODE_ENV === "development") {
  delete mongoose.models["Meal"];
}

export const Meal: Model<IMeal> = mongoose.model<IMeal>("Meal", mealSchema);
