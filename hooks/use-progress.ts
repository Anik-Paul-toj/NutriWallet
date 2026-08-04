"use client";

/**
 * hooks/use-progress.ts
 *
 * Hook for progress analytics and historical goal completion.
 * Re-fetches automatically whenever meals are mutated.
 */

import { useQuery } from "@tanstack/react-query";
import { getCachedMeals } from "@/lib/idb";
import { todayDate, buildDailySummary } from "@/lib/nutrition";
import { useAuthStore } from "@/store/use-auth-store";

export type ProgressFilter = "today" | "7d" | "15d" | "30d" | "custom";

export interface ProgressData {
  success: boolean;
  filter: ProgressFilter;
  startDate: string;
  endDate: string;
  summary: {
    periodDays: number;
    totalCalories: number;
    totalProtein: number;
    totalCarbs: number;
    totalFat: number;
    totalFiber: number;
    totalCost: number;
    periodCaloriesGoal: number;
    periodProteinGoal: number;
    periodCarbsGoal: number;
    periodFatGoal: number;
    periodFiberGoal: number;
    periodBudgetGoal: number;
    avgCalories: number;
    avgProtein: number;
    avgCarbs: number;
    avgFat: number;
    avgFiber: number;
    avgSpending: number;
    overallCaloriesCompletion: number;
    overallProteinCompletion: number;
    overallCarbsCompletion: number;
    overallFatCompletion: number;
    overallFiberCompletion: number;
    overallBudgetCompletion: number;
    avgNutritionScore: number;
    avgBudgetScore: number;
    avgOverallScore: number;
    perfectDaysCount: number;
    currentStreak: number;
    longestStreak: number;
    activeDaysCount: number;
  };
  dailyCards: Array<{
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
  }>;
  heatmap: Array<{ date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }>;
}

export function useProgress(
  filter: ProgressFilter = "7d",
  startDate?: string,
  endDate?: string,
) {
  const user = useAuthStore((s) => s.user);

  return useQuery({
    queryKey: ["progress", filter, startDate, endDate],
    queryFn: async (): Promise<ProgressData> => {
      if (typeof navigator !== "undefined" && navigator.onLine) {
        try {
          const params = new URLSearchParams({ filter });
          if (filter === "custom" && startDate && endDate) {
            params.set("startDate", startDate);
            params.set("endDate", endDate);
          }
          const res = await fetch(`/api/progress?${params.toString()}`, { credentials: "include" });
          if (res.ok) {
            const data = (await res.json()) as ProgressData;
            if (data.success) return data;
          }
        } catch (netErr) {
          console.warn("Fetch progress failed online, generating offline progress fallback", netErr);
        }
      }

      // Offline fallback from IndexedDB
      const goals = user?.dailyGoals ?? { calories: 2000, protein: 150, carbs: 250, fat: 65, fiber: 25, water: 2500 };
      const budget = user?.dailyBudget ?? 200;
      const today = todayDate();
      const meals = await getCachedMeals(today);
      const summary = buildDailySummary(meals, goals, budget, today);

      return {
        success: true,
        filter,
        startDate: today,
        endDate: today,
        summary: {
          periodDays: 1,
          totalCalories: summary.totalCalories,
          totalProtein: summary.totalProtein,
          totalCarbs: summary.totalCarbs,
          totalFat: summary.totalFat,
          totalFiber: summary.totalFiber,
          totalCost: summary.totalCost,
          periodCaloriesGoal: goals.calories,
          periodProteinGoal: goals.protein,
          periodCarbsGoal: goals.carbs,
          periodFatGoal: goals.fat,
          periodFiberGoal: goals.fiber,
          periodBudgetGoal: budget,
          avgCalories: summary.totalCalories,
          avgProtein: summary.totalProtein,
          avgCarbs: summary.totalCarbs,
          avgFat: summary.totalFat,
          avgFiber: summary.totalFiber,
          avgSpending: summary.totalCost,
          overallCaloriesCompletion: summary.caloriesProgress,
          overallProteinCompletion: summary.proteinProgress,
          overallCarbsCompletion: summary.carbsProgress,
          overallFatCompletion: summary.fatProgress,
          overallFiberCompletion: summary.fiberProgress,
          overallBudgetCompletion: summary.budgetProgress,
          avgNutritionScore: summary.caloriesProgress,
          avgBudgetScore: 100,
          avgOverallScore: summary.caloriesProgress,
          perfectDaysCount: 1,
          currentStreak: 1,
          longestStreak: 1,
          activeDaysCount: 1,
        },
        dailyCards: [
          {
            date: today,
            calories: summary.totalCalories,
            protein: summary.totalProtein,
            carbs: summary.totalCarbs,
            fat: summary.totalFat,
            fiber: summary.totalFiber,
            cost: summary.totalCost,
            caloriesCompletion: summary.caloriesProgress,
            proteinCompletion: summary.proteinProgress,
            carbsCompletion: summary.carbsProgress,
            fatCompletion: summary.fatProgress,
            fiberCompletion: summary.fiberProgress,
            waterCompletion: 0,
            budgetCompletion: 100,
            nutritionScore: summary.caloriesProgress,
            budgetScore: 100,
            overallScore: summary.caloriesProgress,
            isPerfect: summary.caloriesProgress >= 80,
            mealsCount: meals.length,
          },
        ],
        heatmap: [{ date: today, count: meals.length, level: (meals.length > 4 ? 4 : meals.length) as any }],
      };
    },
    staleTime: 15_000,
  });
}
