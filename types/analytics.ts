/**
 * types/analytics.ts
 *
 * All data shapes for the Analytics Module.
 */

// ─── Date range ───────────────────────────────────────────────────────────────

export type DateRangeKey = "today" | "7d" | "30d" | "90d" | "365d" | "custom";

export interface DateRange {
  key: DateRangeKey;
  label: string;
  from: string; // YYYY-MM-DD
  to: string;   // YYYY-MM-DD
}

// ─── Per-day chart point ──────────────────────────────────────────────────────

export interface AnalyticsChartPoint {
  date: string;       // YYYY-MM-DD (x axis key)
  label: string;      // "Mon", "3 Jun", etc.
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  cost: number;
  mealsCount: number;
  // goal completion %
  caloriesGoalPct: number;
  proteinGoalPct: number;
  budgetPct: number;
}

// ─── Nutrition analytics ──────────────────────────────────────────────────────

export interface NutritionAnalytics {
  avgCalories: number;
  avgProtein: number;
  avgCarbs: number;
  avgFat: number;
  avgFiber: number;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  totalFiber: number;
  // Goal completion
  daysMetCaloriesGoal: number;
  daysMetProteinGoal: number;
  daysTracked: number;
  caloriesGoalCompletionPct: number;
  proteinGoalCompletionPct: number;
  // Best / worst days
  bestCaloriesDay: string | null;    // YYYY-MM-DD
  worstCaloriesDay: string | null;
  bestProteinDay: string | null;
}

// ─── Budget analytics ─────────────────────────────────────────────────────────

export interface BudgetAnalytics {
  totalSpent: number;
  avgDailySpend: number;
  avgMealCost: number;
  mostExpensiveDay: string | null;   // YYYY-MM-DD
  cheapestDay: string | null;
  mostExpensiveDayAmount: number;
  cheapestDayAmount: number;
  budgetUtilizationPct: number;      // vs daily budget × days
  remainingMonthlyBudget: number;
  costPerGramProtein: number;
}

// ─── Food analytics ───────────────────────────────────────────────────────────

export interface FoodFrequency {
  foodId: string;
  foodName: string;
  emoji: string;
  category: string;
  count: number;
  totalCalories: number;
  totalProtein: number;
  totalCost: number;
  avgCost: number;
}

export interface FoodAnalytics {
  mostEaten: FoodFrequency | null;
  mostExpensive: FoodFrequency | null;
  cheapest: FoodFrequency | null;
  highestProtein: FoodFrequency | null;
  highestCalorie: FoodFrequency | null;
  topFoods: FoodFrequency[];
  // Meal type distribution
  mealTypeBreakdown: Array<{ type: string; count: number; pct: number }>;
  // Category distribution (for pie chart)
  categoryBreakdown: Array<{ category: string; calories: number; pct: number }>;
}

// ─── Body analytics ───────────────────────────────────────────────────────────

export interface BodyAnalytics {
  currentWeight: number | null;
  targetWeight: number | null;
  height: number | null;
  bmi: number | null;
  bmiCategory: string | null;
  weightToLose: number | null;
  weightProgress: number | null; // % towards goal
}

// ─── Insights ─────────────────────────────────────────────────────────────────

export interface AnalyticsInsight {
  id: string;
  type: "success" | "warning" | "info";
  label: string;
  title: string;
  description: string;
}

// ─── Full analytics response ──────────────────────────────────────────────────

export interface AnalyticsData {
  range: DateRange;
  chartPoints: AnalyticsChartPoint[];
  nutrition: NutritionAnalytics;
  budget: BudgetAnalytics;
  food: FoodAnalytics;
  body: BodyAnalytics;
  insights: AnalyticsInsight[];
  totalMeals: number;
  activeDays: number;
}

export interface AnalyticsResponse {
  success: boolean;
  data?: AnalyticsData;
  message?: string;
}
