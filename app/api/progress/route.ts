/**
 * app/api/progress/route.ts
 *
 * Progress & Goal Completion API
 * Returns historical completion, heatmaps, scores, streaks, and trend analytics
 * based on user Meal logs and DailySummary calculations.
 */

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { dbConnect } from "@/lib/db/dbConnect";
import { Meal } from "@/models/Meal";
import { User } from "@/models/User";
import { buildDailySummary } from "@/lib/nutrition";
import type { MealLog } from "@/types/meal";
import type { DailyGoals } from "@/types/auth";

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
    }

    const { searchParams } = req.nextUrl;
    const filter = searchParams.get("filter") ?? "7d"; // "today" | "7d" | "15d" | "30d" | "custom"
    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");

    await dbConnect();
    const userDoc = await User.findById(session.userId).lean();
    if (!userDoc) {
      return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
    }

    const goals: DailyGoals = userDoc.dailyGoals ?? {
      calories: 2000, protein: 150, carbs: 250, fat: 65, fiber: 25, water: 2500,
    };
    const dailyBudget = userDoc.dailyBudget ?? 200;

    // Determine date range boundaries using midnight UTC/local
    const today = new Date();
    let endDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    let startDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    if (filter === "today") {
      startDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    } else if (filter === "7d") {
      startDate.setDate(today.getDate() - 6);
    } else if (filter === "15d") {
      startDate.setDate(today.getDate() - 14);
    } else if (filter === "30d") {
      startDate.setDate(today.getDate() - 29);
    } else if (filter === "custom" && startDateParam && endDateParam) {
      const [sY, sM, sD] = startDateParam.split("-").map(Number);
      const [eY, eM, eD] = endDateParam.split("-").map(Number);
      startDate = new Date(sY, sM - 1, sD);
      endDate = new Date(eY, eM - 1, eD);
    } else {
      startDate.setDate(today.getDate() - 6);
    }

    const startStr = formatDate(startDate);
    const endStr = formatDate(endDate);

    // Fetch meals in range
    const meals = await Meal.find({
      userId: session.userId,
      date: { $gte: startStr, $lte: endStr },
    })
      .populate("foodId")
      .sort({ date: 1, time: 1 })
      .lean();

    const formattedMeals: MealLog[] = meals.map((m: any) => ({
      id: m._id.toString(),
      userId: m.userId.toString(),
      food: m.foodId
        ? {
            id: m.foodId._id.toString(),
            name: m.foodId.name,
            brand: m.foodId.brand ?? "",
            category: m.foodId.category ?? "Snacks",
            unit: m.foodId.unit ?? "g",
            nutritionPer100g: m.foodId.nutritionPer100g,
            defaultServing: m.foodId.defaultServing ?? 100,
            isCustom: m.foodId.isCustom ?? false,
            createdAt: m.foodId.createdAt?.toISOString?.() ?? new Date().toISOString(),
            updatedAt: m.foodId.updatedAt?.toISOString?.() ?? new Date().toISOString(),
          }
        : {
            id: "unknown",
            name: "Logged Item",
            brand: "",
            category: "Snacks",
            unit: "g",
            nutritionPer100g: { calories: 150, protein: 10, carbs: 20, fat: 5, fiber: 2 },
            defaultServing: 100,
            isCustom: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
      foodId: m.foodId?._id?.toString() ?? "unknown",
      weight: m.weight,
      pricePaid: m.pricePaid,
      mealType: m.mealType,
      date: m.date,
      time: m.time,
      calculated: m.calculated,
      notes: m.notes,
      createdAt: m.createdAt?.toISOString?.() ?? new Date().toISOString(),
      updatedAt: m.updatedAt?.toISOString?.() ?? new Date().toISOString(),
    }));

    // Group meals by date
    const mealsByDate = new Map<string, MealLog[]>();
    for (const meal of formattedMeals) {
      if (!mealsByDate.has(meal.date)) {
        mealsByDate.set(meal.date, []);
      }
      mealsByDate.get(meal.date)!.push(meal);
    }

    // Build day-by-day metrics in date sequence
    const daysList: Array<{
      date: string;
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      fiber: number;
      cost: number;
      caloriesCompletion: number;
      proteinCompletion: number;
      carbsCompletion: number;
      fatCompletion: number;
      fiberCompletion: number;
      waterCompletion: number;
      budgetCompletion: number;
      nutritionScore: number;
      budgetScore: number;
      overallScore: number;
      isPerfect: boolean;
      mealsCount: number;
    }> = [];

    const curr = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
    const targetEnd = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());

    while (curr <= targetEnd) {
      const dStr = formatDate(curr);
      const dayMeals = mealsByDate.get(dStr) ?? [];
      const summary = buildDailySummary(dayMeals, goals, dailyBudget, dStr);

      const caloriesComp = summary.caloriesProgress;
      const proteinComp  = summary.proteinProgress;
      const carbsComp    = summary.carbsProgress;
      const fatComp      = summary.fatProgress;
      const fiberComp    = summary.fiberProgress;

      // Nutrition score is 0 if no meals logged
      const nutritionScore = dayMeals.length === 0 ? 0 : Math.min(
        100,
        Math.round(
          (Math.min(100, caloriesComp) +
            Math.min(100, proteinComp) +
            Math.min(100, carbsComp) +
            Math.min(100, fatComp) +
            Math.min(100, fiberComp)) /
            5,
        ),
      );

      const overspendRatio = dailyBudget > 0 ? (summary.totalCost - dailyBudget) / dailyBudget : 0;
      const budgetScore = dayMeals.length === 0 ? 100 : overspendRatio <= 0 ? 100 : Math.max(0, Math.round(100 - overspendRatio * 100));

      const overallScore = dayMeals.length === 0 ? 0 : Math.round(nutritionScore * 0.6 + budgetScore * 0.4);

      // A day is ONLY perfect if meals were logged, calorie goal >= 80%, protein goal >= 70%, and budget not exceeded
      const isPerfect =
        dayMeals.length > 0 &&
        caloriesComp >= 80 &&
        proteinComp >= 70 &&
        summary.totalCost <= dailyBudget;

      daysList.push({
        date: dStr,
        calories: summary.totalCalories,
        protein: summary.totalProtein,
        carbs: summary.totalCarbs,
        fat: summary.totalFat,
        fiber: summary.totalFiber,
        cost: summary.totalCost,
        caloriesCompletion: caloriesComp,
        proteinCompletion: proteinComp,
        carbsCompletion: carbsComp,
        fatCompletion: fatComp,
        fiberCompletion: fiberComp,
        waterCompletion: 0,
        budgetCompletion: budgetScore,
        nutritionScore,
        budgetScore,
        overallScore,
        isPerfect,
        mealsCount: dayMeals.length,
      });

      curr.setDate(curr.getDate() + 1);
    }

    // Period Totals and Multi-day Goals
    const periodDays = daysList.length || 1;

    const totalCalories = Math.round(daysList.reduce((acc, d) => acc + d.calories, 0));
    const totalProtein  = Math.round(daysList.reduce((acc, d) => acc + d.protein, 0) * 10) / 10;
    const totalCarbs    = Math.round(daysList.reduce((acc, d) => acc + d.carbs, 0) * 10) / 10;
    const totalFat      = Math.round(daysList.reduce((acc, d) => acc + d.fat, 0) * 10) / 10;
    const totalFiber    = Math.round(daysList.reduce((acc, d) => acc + d.fiber, 0) * 10) / 10;
    const totalCost     = Math.round(daysList.reduce((acc, d) => acc + d.cost, 0) * 100) / 100;

    const periodCaloriesGoal = Math.round(goals.calories * periodDays);
    const periodProteinGoal  = Math.round(goals.protein * periodDays);
    const periodCarbsGoal    = Math.round(goals.carbs * periodDays);
    const periodFatGoal      = Math.round(goals.fat * periodDays);
    const periodFiberGoal    = Math.round(goals.fiber * periodDays);
    const periodBudgetGoal   = Math.round(dailyBudget * periodDays * 100) / 100;

    const avgCalories = Math.round(totalCalories / periodDays);
    const avgProtein  = Math.round((totalProtein / periodDays) * 10) / 10;
    const avgCarbs    = Math.round((totalCarbs / periodDays) * 10) / 10;
    const avgFat      = Math.round((totalFat / periodDays) * 10) / 10;
    const avgFiber    = Math.round((totalFiber / periodDays) * 10) / 10;
    const avgSpending = Math.round((totalCost / periodDays) * 100) / 100;

    const overallCaloriesCompletion = Math.min(100, Math.round((totalCalories / (periodCaloriesGoal || 1)) * 100));
    const overallProteinCompletion  = Math.min(100, Math.round((totalProtein / (periodProteinGoal || 1)) * 100));
    const overallCarbsCompletion    = Math.min(100, Math.round((totalCarbs / (periodCarbsGoal || 1)) * 100));
    const overallFatCompletion      = Math.min(100, Math.round((totalFat / (periodFatGoal || 1)) * 100));
    const overallFiberCompletion    = Math.min(100, Math.round((totalFiber / (periodFiberGoal || 1)) * 100));
    const overallBudgetCompletion   = Math.min(100, Math.round((totalCost / (periodBudgetGoal || 1)) * 100));

    const avgNutritionScore = Math.round(daysList.reduce((acc, d) => acc + d.nutritionScore, 0) / periodDays);
    const avgBudgetScore    = Math.round(daysList.reduce((acc, d) => acc + d.budgetScore, 0) / periodDays);
    const avgOverallScore   = Math.round(daysList.reduce((acc, d) => acc + d.overallScore, 0) / periodDays);

    const perfectDaysCount  = daysList.filter((d) => d.isPerfect).length;

    // Calculate Streaks
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;

    for (let i = daysList.length - 1; i >= 0; i--) {
      if (daysList[i].isPerfect || (daysList[i].mealsCount > 0 && daysList[i].caloriesCompletion >= 70)) {
        currentStreak++;
      } else {
        break;
      }
    }

    for (const day of daysList) {
      if (day.isPerfect || (day.mealsCount > 0 && day.caloriesCompletion >= 70)) {
        tempStreak++;
        if (tempStreak > longestStreak) longestStreak = tempStreak;
      } else {
        tempStreak = 0;
      }
    }

    // Heatmap (Last 90 days)
    const heatmapStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    heatmapStart.setDate(today.getDate() - 89);
    const heatmapEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    const heatmapMeals = await Meal.find({
      userId: session.userId,
      date: { $gte: formatDate(heatmapStart), $lte: formatDate(heatmapEnd) },
    }).lean();

    const heatmapMealMap = new Map<string, number>();
    for (const m of heatmapMeals) {
      heatmapMealMap.set(m.date, (heatmapMealMap.get(m.date) ?? 0) + 1);
    }

    const heatmap: Array<{ date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }> = [];
    const hCurr = new Date(heatmapStart);
    while (hCurr <= heatmapEnd) {
      const hStr = formatDate(hCurr);
      const count = heatmapMealMap.get(hStr) ?? 0;
      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (count === 1) level = 1;
      else if (count === 2) level = 2;
      else if (count === 3) level = 3;
      else if (count >= 4) level = 4;

      heatmap.push({ date: hStr, count, level });
      hCurr.setDate(hCurr.getDate() + 1);
    }

    return NextResponse.json({
      success: true,
      filter,
      startDate: startStr,
      endDate: endStr,
      summary: {
        periodDays,
        totalCalories,
        totalProtein,
        totalCarbs,
        totalFat,
        totalFiber,
        totalCost,
        periodCaloriesGoal,
        periodProteinGoal,
        periodCarbsGoal,
        periodFatGoal,
        periodFiberGoal,
        periodBudgetGoal,
        avgCalories,
        avgProtein,
        avgCarbs,
        avgFat,
        avgFiber,
        avgSpending,
        overallCaloriesCompletion,
        overallProteinCompletion,
        overallCarbsCompletion,
        overallFatCompletion,
        overallFiberCompletion,
        overallBudgetCompletion,
        avgNutritionScore,
        avgBudgetScore,
        avgOverallScore,
        perfectDaysCount,
        currentStreak,
        longestStreak,
        activeDaysCount: periodDays,
      },
      dailyCards: daysList.reverse(),
      heatmap,
    });
  } catch (err) {
    console.error("[GET /api/progress]", err);
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}

function formatDate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}
