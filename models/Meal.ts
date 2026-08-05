/**
 * models/Meal.ts
 *
 * Mongoose Multi-Item Meal schema with safe legacy backward compatibility.
 */

import mongoose, { type Document, type Model, Schema } from "mongoose";
import type { MealType, CalculatedNutrition } from "@/types/meal";

export interface IMealItem {
  foodId: mongoose.Types.ObjectId | string;
  foodName: string;
  emoji?: string;
  category?: string;
  quantity: number;
  unit?: string;
  measurement?: {
    type?: string;
    averageWeight?: number;
    displayUnit?: string;
  };
  calculatedWeight: number; // grams
  pricePaid: number;        // INR
  nutrition: CalculatedNutrition;
}

export interface IMeal extends Document {
  userId: mongoose.Types.ObjectId;
  mealType: MealType;
  mealName?: string;
  date: string;         // "YYYY-MM-DD"
  time: string;         // "HH:MM"
  notes?: string;
  items: IMealItem[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  totalFiber: number;
  totalCost: number;

  // Legacy single-food fields for backward compatibility
  foodId?: mongoose.Types.ObjectId;
  weight?: number;
  pricePaid?: number;
  calculated?: CalculatedNutrition;

  createdAt: Date;
  updatedAt: Date;
}

// ─── Sub-schemas ──────────────────────────────────────────────────────────────

const nutritionSchema = new Schema<CalculatedNutrition>(
  {
    calories: { type: Number, required: true, min: 0 },
    protein:  { type: Number, required: true, min: 0 },
    carbs:    { type: Number, required: true, min: 0 },
    fat:      { type: Number, required: true, min: 0 },
    fiber:    { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const mealItemSchema = new Schema<IMealItem>(
  {
    foodId: { type: Schema.Types.Mixed, required: true },
    foodName: { type: String, required: true, trim: true },
    emoji: { type: String },
    category: { type: String },
    quantity: { type: Number, required: true, min: 0.1 },
    unit: { type: String },
    measurement: { type: Schema.Types.Mixed },
    calculatedWeight: { type: Number, required: true, min: 0.1 },
    pricePaid: { type: Number, required: true, min: 0 },
    nutrition: { type: nutritionSchema, required: true },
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
    mealType: {
      type: String,
      required: [true, "Meal type is required"],
      enum: [
        "Breakfast",
        "Morning Snack",
        "Lunch",
        "Pre Workout",
        "Post Workout",
        "Evening Snack",
        "Dinner",
        "Late Night",
        "Snack",
      ],
    },
    mealName: {
      type: String,
      trim: true,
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
    items: {
      type: [mealItemSchema],
      default: [],
    },
    totalCalories: { type: Number, default: 0 },
    totalProtein:  { type: Number, default: 0 },
    totalCarbs:    { type: Number, default: 0 },
    totalFat:      { type: Number, default: 0 },
    totalFiber:    { type: Number, default: 0 },
    totalCost:     { type: Number, default: 0 },
    notes: {
      type: String,
      maxlength: [500, "Notes must be at most 500 characters"],
      trim: true,
    },

    // Legacy fields
    foodId:    { type: Schema.Types.ObjectId, ref: "Food" },
    weight:    { type: Number },
    pricePaid: { type: Number },
    calculated: { type: nutritionSchema },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        ret["id"] = (ret["_id"] as { toString(): string }).toString();
        delete ret["_id"];
        delete ret["__v"];
        ret["userId"] = (ret["userId"] as { toString(): string }).toString();
        return ret;
      },
    },
  },
);

// ─── Indexes ──────────────────────────────────────────────────────────────────

mealSchema.index({ userId: 1, date: 1 });
mealSchema.index({ userId: 1, createdAt: -1 });

// Singleton guard for hot-reload
if (process.env.NODE_ENV === "development") {
  delete mongoose.models["Meal"];
}

export const Meal: Model<IMeal> = mongoose.model<IMeal>("Meal", mealSchema);
