/**
 * GET /api/analytics?from=YYYY-MM-DD&to=YYYY-MM-DD
 *
 * Returns the full analytics payload for a date range.
 * Everything is computed server-side via MongoDB aggregation pipelines
 * so the client receives ready-to-render data with no further processing.
 */

import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { getSession } from "@/lib/auth/session";
import { dbConnect } from "@/lib/db/dbConnect";
import { Meal } from "@/models/Meal";
import { User } from "@/models/User";
import { todayDate } from "@/lib/nutrition";
import type {
  AnalyticsResponse, AnalyticsData, AnalyticsChartPoint,
  NutritionAnalytics, BudgetAnalytics, FoodAnalytics,
  BodyAnalytics, AnalyticsInsight, FoodFrequency, DateRange, DateRangeKey,
} from "@/types/analytics";

// Force dynamic so cookies() is always evaluated per-request
export const dynamic = "force-dynamic";

// ─── Date helpers ─────────────────────────────────────────────────────────────

function nDaysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function shortLabel(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function daysBetween(from: string, to: string): number {
  return Math.max(
    1,
    Math.round(
      (new Date(to + "T00:00:00").getTime() - new Date(from + "T00:00:00").getTime()) /
        86_400_000,
    ) + 1,
  );
}

function round2(n: number) { return Math.round(n * 100) / 100; }

// ─── Insight generator ────────────────────────────────────────────────────────

function generateInsights(
  nutrition: NutritionAnalytics,
  budget: BudgetAnalytics,
  food: FoodAnalytics,
  daysInRange: number,
  goals: { calories: number; protein: number; dailyBudget: number },
): AnalyticsInsight[] {
  const insights: AnalyticsInsight[] = [];

  // Protein goal streak
  if (nutrition.daysTracked > 0) {
    const proteinPct = Math.round(
      (nutrition.daysMetProteinGoal / nutrition.daysTracked) * 100,
    );
    insights.push({
      id: "protein-goal",
      type: proteinPct >= 70 ? "success" : proteinPct >= 40 ? "info" : "warning",
      label: "Protein goal",
      title:
        proteinPct >= 70
          ? `You hit your protein goal ${nutrition.daysMetProteinGoal} of ${nutrition.daysTracked} days`
          : `Protein goal met only ${nutrition.daysMetProteinGoal} of ${nutrition.daysTracked} days`,
      description:
        proteinPct >= 70
          ? "Strong consistency — your protein intake is on track."
          : "Try adding eggs, paneer, or soya chunks to close the gap cheaply.",
    });
  }

  // Budget efficiency
  if (budget.avgDailySpend > 0 && goals.dailyBudget > 0) {
    const pct = round2((budget.avgDailySpend / goals.dailyBudget) * 100);
    insights.push({
      id: "budget-efficiency",
      type: pct <= 85 ? "success" : pct <= 100 ? "info" : "warning",
      label: "Budget",
      title:
        pct <= 85
          ? `You spent ${pct}% of your daily budget on average`
          : pct <= 100
          ? `Average daily spend is ₹${Math.round(budget.avgDailySpend)}`
          : `Average daily spend exceeds budget by ${Math.round(pct - 100)}%`,
      description: `Average daily food cost is ₹${Math.round(budget.avgDailySpend)}.`,
    });
  }

  // Cost per gram protein
  if (budget.costPerGramProtein > 0) {
    insights.push({
      id: "cost-protein",
      type: budget.costPerGramProtein < 2 ? "success" : budget.costPerGramProtein < 5 ? "info" : "warning",
      label: "Value",
      title: `Cost per gram of protein: ₹${budget.costPerGramProtein.toFixed(2)}`,
      description:
        budget.costPerGramProtein < 2
          ? "Excellent protein value — you're getting high protein at low cost."
          : "Look for cheaper protein sources like eggs, dal, or soya chunks.",
    });
  }

  // Most eaten food
  if (food.mostEaten) {
    insights.push({
      id: "most-eaten",
      type: "info",
      label: "Habit",
      title: `${food.mostEaten.emoji} ${food.mostEaten.foodName} is your most logged food`,
      description: `Logged ${food.mostEaten.count} times, contributing ₹${Math.round(food.mostEaten.totalCost)} in total cost.`,
    });
  }

  // Calories goal consistency
  if (nutrition.daysTracked > 0 && nutrition.daysMetCaloriesGoal > 0) {
    insights.push({
      id: "calories-consistency",
      type: nutrition.caloriesGoalCompletionPct >= 60 ? "success" : "warning",
      label: "Calories",
      title: `Calorie goal reached ${nutrition.daysMetCaloriesGoal} of ${nutrition.daysTracked} tracked days`,
      description:
        nutrition.avgCalories > 0
          ? `Your average daily intake is ${Math.round(nutrition.avgCalories)} kcal (goal: ${goals.calories} kcal).`
          : "Log more meals to see your calorie trend.",
    });
  }

  // Meal type skew
  const dinnerEntry = food.mealTypeBreakdown.find((m) => m.type === "Dinner");
  if (dinnerEntry && dinnerEntry.pct > 45) {
    insights.push({
      id: "dinner-heavy",
      type: "warning",
      label: "Meal pattern",
      title: `${Math.round(dinnerEntry.pct)}% of your meals are dinner`,
      description:
        "Heavy dinner loading can impact sleep and metabolism — try distributing calories earlier.",
    });
  }

  return insights.slice(0, 6);
}

// ─── Route ────────────────────────────────────────────────────────────────────

export async function GET(req: NextRequest): Promise<NextResponse<AnalyticsResponse>> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
    }

    const { searchParams } = req.nextUrl;
    const today = todayDate();
    const fromParam = searchParams.get("from");
    const toParam   = searchParams.get("to");
    const rangeKey  = (searchParams.get("range") ?? "30d") as DateRangeKey;

    let from = fromParam ?? nDaysAgo(29);
    let to   = toParam   ?? today;

    // Clamp order
    if (from > to) [from, to] = [to, from];

    const rangeLabel: Record<DateRangeKey, string> = {
      today: "Today",
      "7d":  "Last 7 days",
      "30d": "Last 30 days",
      "90d": "Last 90 days",
      "365d":"Last year",
      custom: `${from} → ${to}`,
    };

    const dateRange: DateRange = { key: rangeKey, label: rangeLabel[rangeKey], from, to };

    await dbConnect();

    const userId = new mongoose.Types.ObjectId(session.userId);

    // ── Fetch user for goals ──────────────────────────────────────────────────
    const user = await User.findById(userId).lean();
    if (!user) {
      return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
    }

    const goals = user.dailyGoals as { calories: number; protein: number; carbs: number; fat: number; fiber: number; water: number };
    const dailyBudget   = user.dailyBudget ?? 0;
    const monthlyBudget = user.monthlyBudget ?? 0;
    const daysInRange   = daysBetween(from, to);

    // ── Per-day aggregation ───────────────────────────────────────────────────
    const dailyAgg = await Meal.aggregate([
      { $match: { userId, date: { $gte: from, $lte: to } } },
      {
        $group: {
          _id: "$date",
          calories:   { $sum: "$calculated.calories" },
          protein:    { $sum: "$calculated.protein" },
          carbs:      { $sum: "$calculated.carbs" },
          fat:        { $sum: "$calculated.fat" },
          fiber:      { $sum: "$calculated.fiber" },
          cost:       { $sum: "$pricePaid" },
          mealsCount: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // ── Food frequency aggregation ────────────────────────────────────────────
    const foodAgg = await Meal.aggregate([
      { $match: { userId, date: { $gte: from, $lte: to } } },
      {
        $group: {
          _id:           "$foodId",
          count:         { $sum: 1 },
          totalCalories: { $sum: "$calculated.calories" },
          totalProtein:  { $sum: "$calculated.protein" },
          totalCost:     { $sum: "$pricePaid" },
        },
      },
      {
        $lookup: {
          from:         "foods",
          localField:   "_id",
          foreignField: "_id",
          as:           "food",
        },
      },
      { $unwind: { path: "$food", preserveNullAndEmptyArrays: false } },
      {
        $project: {
          foodId:        { $toString: "$_id" },
          foodName:      "$food.name",
          emoji:         { $ifNull: ["$food.emoji", "🍽️"] },
          category:      "$food.category",
          count:         1,
          totalCalories: 1,
          totalProtein:  1,
          totalCost:     1,
          avgCost:       { $divide: ["$totalCost", "$count"] },
        },
      },
      { $sort: { count: -1 } },
    ]);

    // ── Meal type breakdown ───────────────────────────────────────────────────
    const mealTypeAgg = await Meal.aggregate([
      { $match: { userId, date: { $gte: from, $lte: to } } },
      { $group: { _id: "$mealType", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);

    // ── Category breakdown ────────────────────────────────────────────────────
    const categoryAgg = await Meal.aggregate([
      { $match: { userId, date: { $gte: from, $lte: to } } },
      {
        $lookup: {
          from:         "foods",
          localField:   "foodId",
          foreignField: "_id",
          as:           "food",
        },
      },
      { $unwind: { path: "$food", preserveNullAndEmptyArrays: false } },
      {
        $group: {
          _id:      "$food.category",
          calories: { $sum: "$calculated.calories" },
        },
      },
      { $sort: { calories: -1 } },
    ]);

    // ── Build chart points ────────────────────────────────────────────────────
    const dailyMap = new Map(dailyAgg.map((d) => [d._id as string, d]));

    // Fill every date in the range (even days with no meals = zeros)
    const chartPoints: AnalyticsChartPoint[] = [];
    const cursor = new Date(from + "T00:00:00");
    const end    = new Date(to   + "T00:00:00");
    while (cursor <= end) {
      const dateStr = cursor.toISOString().slice(0, 10);
      const d = dailyMap.get(dateStr);
      const cal  = d?.calories   ?? 0;
      const pro  = d?.protein    ?? 0;
      const cost = d?.cost       ?? 0;
      chartPoints.push({
        date:             dateStr,
        label:            shortLabel(dateStr),
        calories:         round2(cal),
        protein:          round2(pro),
        carbs:            round2(d?.carbs ?? 0),
        fat:              round2(d?.fat   ?? 0),
        fiber:            round2(d?.fiber ?? 0),
        cost:             round2(cost),
        mealsCount:       d?.mealsCount ?? 0,
        caloriesGoalPct:  goals.calories > 0 ? round2(Math.min(100, (cal  / goals.calories) * 100)) : 0,
        proteinGoalPct:   goals.protein  > 0 ? round2(Math.min(100, (pro  / goals.protein)  * 100)) : 0,
        budgetPct:        dailyBudget    > 0 ? round2(Math.min(100, (cost / dailyBudget)    * 100)) : 0,
      });
      cursor.setDate(cursor.getDate() + 1);
    }

    // ── Nutrition analytics ───────────────────────────────────────────────────
    const trackedDays  = chartPoints.filter((p) => p.mealsCount > 0);
    const activeDays   = trackedDays.length;
    const totalCalories = round2(trackedDays.reduce((s, p) => s + p.calories, 0));
    const totalProtein  = round2(trackedDays.reduce((s, p) => s + p.protein,  0));
    const totalCarbs    = round2(trackedDays.reduce((s, p) => s + p.carbs,    0));
    const totalFat      = round2(trackedDays.reduce((s, p) => s + p.fat,      0));
    const totalFiber    = round2(trackedDays.reduce((s, p) => s + p.fiber,    0));
    const daysMetCal    = trackedDays.filter((p) => p.calories >= goals.calories * 0.85).length;
    const daysMetPro    = trackedDays.filter((p) => p.protein  >= goals.protein  * 0.85).length;

    const sortedByCal  = [...trackedDays].sort((a, b) => b.calories - a.calories);
    const nutrition: NutritionAnalytics = {
      avgCalories: activeDays > 0 ? round2(totalCalories / activeDays) : 0,
      avgProtein:  activeDays > 0 ? round2(totalProtein  / activeDays) : 0,
      avgCarbs:    activeDays > 0 ? round2(totalCarbs    / activeDays) : 0,
      avgFat:      activeDays > 0 ? round2(totalFat      / activeDays) : 0,
      avgFiber:    activeDays > 0 ? round2(totalFiber    / activeDays) : 0,
      totalCalories, totalProtein, totalCarbs, totalFat, totalFiber,
      daysTracked:                activeDays,
      daysMetCaloriesGoal:        daysMetCal,
      daysMetProteinGoal:         daysMetPro,
      caloriesGoalCompletionPct:  activeDays > 0 ? round2((daysMetCal / activeDays) * 100) : 0,
      proteinGoalCompletionPct:   activeDays > 0 ? round2((daysMetPro / activeDays) * 100) : 0,
      bestCaloriesDay:  sortedByCal[0]?.date ?? null,
      worstCaloriesDay: sortedByCal[sortedByCal.length - 1]?.date ?? null,
      bestProteinDay:   [...trackedDays].sort((a, b) => b.protein - a.protein)[0]?.date ?? null,
    };

    // ── Budget analytics ──────────────────────────────────────────────────────
    const totalSpent    = round2(trackedDays.reduce((s, p) => s + p.cost, 0));
    const totalMealsAll = trackedDays.reduce((s, p) => s + p.mealsCount, 0);
    const sortedByCost  = [...trackedDays].sort((a, b) => b.cost - a.cost);
    const totalProteinVal = totalProtein;

    const budget: BudgetAnalytics = {
      totalSpent,
      avgDailySpend:          activeDays > 0 ? round2(totalSpent / activeDays) : 0,
      avgMealCost:            totalMealsAll > 0 ? round2(totalSpent / totalMealsAll) : 0,
      mostExpensiveDay:       sortedByCost[0]?.date ?? null,
      cheapestDay:            sortedByCost[sortedByCost.length - 1]?.date ?? null,
      mostExpensiveDayAmount: sortedByCost[0]?.cost ?? 0,
      cheapestDayAmount:      sortedByCost[sortedByCost.length - 1]?.cost ?? 0,
      budgetUtilizationPct:   dailyBudget > 0 && activeDays > 0
        ? round2((totalSpent / (dailyBudget * activeDays)) * 100)
        : 0,
      remainingMonthlyBudget: Math.max(0, monthlyBudget - totalSpent),
      costPerGramProtein:     totalProteinVal > 0 ? round2(totalSpent / totalProteinVal) : 0,
    };

    // ── Food analytics ────────────────────────────────────────────────────────
    const topFoods: FoodFrequency[] = (foodAgg as Array<Record<string, unknown>>).map((f) => ({
      foodId:        f["foodId"] as string,
      foodName:      f["foodName"] as string,
      emoji:         f["emoji"] as string,
      category:      f["category"] as string,
      count:         f["count"] as number,
      totalCalories: round2(f["totalCalories"] as number),
      totalProtein:  round2(f["totalProtein"] as number),
      totalCost:     round2(f["totalCost"] as number),
      avgCost:       round2(f["avgCost"] as number),
    }));

    const totalMealsCount = totalMealsAll;
    const mealTypeBreakdown = (mealTypeAgg as Array<{ _id: string; count: number }>).map((m) => ({
      type:  m._id,
      count: m.count,
      pct:   totalMealsCount > 0 ? round2((m.count / totalMealsCount) * 100) : 0,
    }));

    const totalCatCalories = (categoryAgg as Array<{ _id: string; calories: number }>).reduce(
      (s, c) => s + c.calories, 0,
    );
    const categoryBreakdown = (categoryAgg as Array<{ _id: string; calories: number }>).map((c) => ({
      category: c._id,
      calories: round2(c.calories),
      pct:      totalCatCalories > 0 ? round2((c.calories / totalCatCalories) * 100) : 0,
    }));

    const sortedByCount   = [...topFoods];
    const sortedByCostF   = [...topFoods].sort((a, b) => b.avgCost - a.avgCost);
    const sortedByCostAsc = [...topFoods].sort((a, b) => a.avgCost - b.avgCost);
    const sortedByPro     = [...topFoods].sort((a, b) => b.totalProtein - a.totalProtein);
    const sortedByCalFood = [...topFoods].sort((a, b) => b.totalCalories - a.totalCalories);

    const food: FoodAnalytics = {
      mostEaten:       sortedByCount[0]    ?? null,
      mostExpensive:   sortedByCostF[0]    ?? null,
      cheapest:        sortedByCostAsc[0]  ?? null,
      highestProtein:  sortedByPro[0]      ?? null,
      highestCalorie:  sortedByCalFood[0]  ?? null,
      topFoods:        topFoods.slice(0, 8),
      mealTypeBreakdown,
      categoryBreakdown,
    };

    // ── Body analytics ────────────────────────────────────────────────────────
    const bodyInfo = user.bodyInfo as { currentWeight?: number; targetWeight?: number; height?: number } | undefined;
    const cw = bodyInfo?.currentWeight ?? null;
    const tw = bodyInfo?.targetWeight  ?? null;
    const h  = bodyInfo?.height        ?? null;

    let bmi: number | null = null;
    let bmiCategory: string | null = null;
    if (cw && h) {
      const hm = h / 100;
      bmi = round2(cw / (hm * hm));
      bmiCategory =
        bmi < 18.5 ? "Underweight" :
        bmi < 25   ? "Normal weight" :
        bmi < 30   ? "Overweight" :
                     "Obese";
    }

    let weightProgress: number | null = null;
    if (cw && tw) {
      // Progress = how far moved from start (assume start = cw, goal = tw)
      // Since we don't track historical weight, show current vs target
      const diff = Math.abs(tw - cw);
      weightProgress = diff > 0 ? 0 : 100; // 0% until we log weight changes
    }

    const body: BodyAnalytics = {
      currentWeight:  cw,
      targetWeight:   tw,
      height:         h,
      bmi,
      bmiCategory,
      weightToLose:   cw && tw ? round2(Math.max(0, cw - tw)) : null,
      weightProgress,
    };

    // ── Insights ──────────────────────────────────────────────────────────────
    const insights = generateInsights(
      nutrition, budget, food, daysInRange,
      { calories: goals.calories, protein: goals.protein, dailyBudget },
    );

    const analyticsData: AnalyticsData = {
      range:       dateRange,
      chartPoints,
      nutrition,
      budget,
      food,
      body,
      insights,
      totalMeals:  totalMealsAll,
      activeDays,
    };

    return NextResponse.json({ success: true, data: analyticsData }, { status: 200 });
  } catch (err) {
    console.error("[GET /api/analytics]", err);
    return NextResponse.json({ success: false, message: "Failed to load analytics" }, { status: 500 });
  }
}
