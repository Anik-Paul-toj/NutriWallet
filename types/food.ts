/**
 * types/food.ts
 *
 * Type definitions for the Food Master Database.
 * All nutritional values are per 100g unless specified otherwise.
 */

// ─── Measurement Data ──────────────────────────────────────────────────────────

export type MeasurementType =
  | "grams"
  | "ml"
  | "piece"
  | "slice"
  | "cup"
  | "bowl"
  | "plate"
  | "packet"
  | "tablespoon"
  | "teaspoon";

export interface FoodMeasurement {
  type: MeasurementType;
  averageWeight?: number;
  displayUnit?: string;
  portionOptions?: (number | { label: string; grams: number })[];
}

// ─── Nutrition Data ───────────────────────────────────────────────────────────

export interface NutritionPer100g {
  calories: number;  // kcal
  protein: number;   // grams
  carbs: number;     // grams
  fat: number;       // grams
  fiber: number;     // grams
}

// ─── Food Categories ──────────────────────────────────────────────────────────

export type FoodCategory =
  | "Protein"
  | "Grains"
  | "Vegetables"
  | "Fruits"
  | "Dairy"
  | "Nuts & Seeds"
  | "Legumes"
  | "Beverages"
  | "Snacks"
  | "Custom";

export type FoodUnit = "g" | "ml" | "piece" | "cup" | "tbsp" | "tsp";

// ─── Serving Options ──────────────────────────────────────────────────────────

export interface ServingOption {
  label: string;     // e.g. "1 medium banana", "1 scoop"
  grams: number;     // equivalent weight in grams
}

// ─── Food Document ────────────────────────────────────────────────────────────

export interface Food {
  id: string;
  name: string;
  category: FoodCategory;
  unit: FoodUnit;
  displayUnit?: string;        // optional user-friendly display unit (e.g. "bowl", "glass")
  brand?: string;
  emoji?: string;               // optional emoji for visual identification
  nutritionPer100g: NutritionPer100g;
  defaultServing: number;       // in the unit specified above
  servingOptions?: ServingOption[]; // pre-defined serving size shortcuts
  measurement?: FoodMeasurement;  // intelligent measurement definition
  image?: string;
  categoryColor?: string;       // optional hex color override for category badge
  trackCost?: boolean;          // whether to track cost for this food (default: true)
  favorite?: boolean;           // user favorite flag (default: false)
  isCustom: boolean;            // true if user-created, false if from master database
  userId?: string;              // only set if isCustom is true
  createdAt: string;
  updatedAt: string;
}

// ─── API Response Types ───────────────────────────────────────────────────────

export interface FoodSearchResult {
  foods: Food[];
  total: number;
}

export interface FoodResponse {
  success: boolean;
  food?: Food;
  message?: string;
  errors?: Record<string, string[]>;
}

export interface FoodsResponse {
  success: boolean;
  foods?: Food[];
  total?: number;
  message?: string;
}

// ─── Form Input Types ─────────────────────────────────────────────────────────

export interface CreateFoodInput {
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
  trackCost?: boolean;
  favorite?: boolean;
}

export interface UpdateFoodInput {
  name?: string;
  category?: FoodCategory;
  unit?: FoodUnit;
  displayUnit?: string;
  brand?: string;
  emoji?: string;
  nutritionPer100g?: Partial<NutritionPer100g>;
  defaultServing?: number;
  servingOptions?: ServingOption[];
  measurement?: FoodMeasurement;
  image?: string;
  categoryColor?: string;
  trackCost?: boolean;
  favorite?: boolean;
}
