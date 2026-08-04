/**
 * models/Food.ts
 *
 * Mongoose Food schema for the Food Master Database.
 * Supports both system-provided foods and user-custom foods.
 */

import mongoose, { type Document, type Model, Schema } from "mongoose";
import type { NutritionPer100g, FoodCategory, FoodUnit, ServingOption, FoodMeasurement } from "@/types/food";

// ─── Document interface ───────────────────────────────────────────────────────

export interface IFood extends Document {
  name: string;
  category: FoodCategory;
  unit: FoodUnit;
  displayUnit?: string;
  brand?: string;
  emoji?: string;
  nutritionPer100g: NutritionPer100g;
  defaultServing: number;
  servingOptions?: ServingOption[];
  measurement?: FoodMeasurement;
  image?: string;
  categoryColor?: string;
  trackCost: boolean;
  favorite: boolean;
  isCustom: boolean;
  userId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Sub-schemas ──────────────────────────────────────────────────────────────

const nutritionPer100gSchema = new Schema<NutritionPer100g>(
  {
    calories: { type: Number, required: true, min: 0 },
    protein:  { type: Number, required: true, min: 0 },
    carbs:    { type: Number, required: true, min: 0 },
    fat:      { type: Number, required: true, min: 0 },
    fiber:    { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const servingOptionSchema = new Schema<ServingOption>(
  {
    label: { type: String, required: true, trim: true },
    grams: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const measurementSchema = new Schema<FoodMeasurement>(
  {
    type: { type: String, required: true },
    averageWeight: { type: Number },
    displayUnit: { type: String },
    portionOptions: { type: Schema.Types.Mixed },
  },
  { _id: false },
);

// ─── Main schema ──────────────────────────────────────────────────────────────

const foodSchema = new Schema<IFood>(
  {
    name: {
      type: String,
      required: [true, "Food name is required"],
      trim: true,
      minlength: [2, "Food name must be at least 2 characters"],
      maxlength: [100, "Food name must be at most 100 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: [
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
      ],
    },
    unit: {
      type: String,
      required: [true, "Unit is required"],
      enum: ["g", "ml", "piece", "cup", "tbsp", "tsp"],
      default: "g",
    },
    displayUnit: {
      type: String,
      trim: true,
      maxlength: [20, "Display unit must be at most 20 characters"],
    },
    brand: {
      type: String,
      trim: true,
      maxlength: [50, "Brand name must be at most 50 characters"],
    },
    emoji: {
      type: String,
      trim: true,
      maxlength: [10, "Emoji must be at most 10 characters"],
    },
    nutritionPer100g: {
      type: nutritionPer100gSchema,
      required: [true, "Nutrition data is required"],
    },
    defaultServing: {
      type: Number,
      required: [true, "Default serving size is required"],
      min: [0, "Default serving must be positive"],
    },
    servingOptions: {
      type: [servingOptionSchema],
      default: undefined,
    },
    measurement: {
      type: measurementSchema,
      default: undefined,
    },
    image: {
      type: String,
      trim: true,
    },
    categoryColor: {
      type: String,
      trim: true,
      match: [/^#[0-9A-Fa-f]{6}$/, "Category color must be a valid hex color"],
    },
    trackCost: {
      type: Boolean,
      default: true,
    },
    favorite: {
      type: Boolean,
      default: false,
    },
    isCustom: {
      type: Boolean,
      default: false,
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: function (this: IFood) {
        return this.isCustom === true;
      },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        ret["id"] = (ret["_id"] as { toString(): string }).toString();
        delete ret["_id"];
        delete ret["__v"];
        if (ret["userId"]) {
          ret["userId"] = (ret["userId"] as { toString(): string }).toString();
        }
        return ret;
      },
    },
  },
);

// ─── Indexes ──────────────────────────────────────────────────────────────────

foodSchema.index({ name: "text", brand: "text" });
foodSchema.index({ userId: 1, isCustom: 1 });
foodSchema.index({ category: 1 });
foodSchema.index({ favorite: 1 });

// ─── Model (singleton guard) ──────────────────────────────────────────────────

if (process.env.NODE_ENV === "development") {
  delete mongoose.models["Food"];
}

export const Food: Model<IFood> = mongoose.model<IFood>("Food", foodSchema);
