"use client";

/**
 * hooks/use-meals.ts
 *
 * TanStack Query hooks for meal CRUD with full offline IndexedDB caching,
 * toast feedback notifications, and automatic offline queue synchronization.
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useMealStore } from "@/store/use-meal-store";
import { useAuthStore } from "@/store/use-auth-store";
import { useToast } from "@/providers/toast-provider";
import { todayDate, buildDailySummary, calculateNutrition } from "@/lib/nutrition";
import {
  getCachedMeals,
  saveCachedMeals,
  saveCachedMeal,
  deleteCachedMeal,
  getCachedSummary,
  saveCachedSummary,
  enqueueOfflineAction,
  getCachedFoods,
} from "@/lib/idb";
import type {
  MealLog, DailySummary,
  MealsResponse, MealResponse, DailySummaryResponse,
  CreateMealInput, UpdateMealInput,
} from "@/types/meal";
import type { Food } from "@/types/food";

// ─── Query keys ───────────────────────────────────────────────────────────────

export const mealKeys = {
  summary: (date: string) => ["daily-summary", date] as const,
  list:    (date: string) => ["meals", date]          as const,
  detail:  (id: string)   => ["meals", "detail", id]  as const,
};

// ─── useDailySummary ──────────────────────────────────────────────────────────

export function useDailySummary(date: string = todayDate()) {
  const hydrate   = useMealStore((s) => s.hydrate);
  const setStatus = useMealStore((s) => s.setStatus);

  return useQuery({
    queryKey: mealKeys.summary(date),
    queryFn: async (): Promise<{ summary: DailySummary; meals: MealLog[] }> => {
      setStatus("loading");

      if (typeof navigator !== "undefined" && navigator.onLine) {
        try {
          const res = await fetch(`/api/daily-summary?date=${date}`, { credentials: "include" });
          if (res.ok) {
            const data = (await res.json()) as DailySummaryResponse;
            if (data.success && data.summary) {
              await saveCachedSummary(data.summary);
              if (data.meals) {
                await saveCachedMeals(data.meals);
              }
              hydrate(data.meals ?? [], data.summary);
              return { summary: data.summary, meals: data.meals ?? [] };
            }
          }
        } catch (netErr) {
          console.warn("Network request failed, falling back to IndexedDB:", netErr);
        }
      }

      // Offline / network fallback
      const cachedMeals = await getCachedMeals(date);
      let cachedSummary = await getCachedSummary(date);

      if (!cachedSummary && cachedMeals.length > 0) {
        const userState = useAuthStore.getState().user;
        const goals = userState?.dailyGoals ?? { calories: 2000, protein: 150, carbs: 250, fat: 65, fiber: 25, water: 2500 };
        const budget = userState?.dailyBudget ?? 0;
        cachedSummary = buildDailySummary(cachedMeals, goals, budget, date);
      }

      if (cachedSummary) {
        hydrate(cachedMeals, cachedSummary);
        return { summary: cachedSummary, meals: cachedMeals };
      }

      const fallbackSummary: DailySummary = {
        date,
        mealsCount: 0,
        totalCalories: 0,
        totalProtein: 0,
        totalCarbs: 0,
        totalFat: 0,
        totalFiber: 0,
        totalCost: 0,
        remainingCalories: 2000,
        remainingProtein: 150,
        remainingCarbs: 250,
        remainingFat: 65,
        remainingFiber: 25,
        remainingBudget: 0,
        caloriesProgress: 0,
        proteinProgress: 0,
        carbsProgress: 0,
        fatProgress: 0,
        fiberProgress: 0,
        budgetProgress: 0,
      };

      hydrate([], fallbackSummary);
      return { summary: fallbackSummary, meals: [] };
    },
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
}

// ─── useMeals ─────────────────────────────────────────────────────────────────

export function useMeals(date: string = todayDate()) {
  return useQuery({
    queryKey: mealKeys.list(date),
    queryFn: async (): Promise<MealLog[]> => {
      if (typeof navigator !== "undefined" && navigator.onLine) {
        try {
          const res = await fetch(`/api/meals?date=${date}`, { credentials: "include" });
          if (res.ok) {
            const data = (await res.json()) as MealsResponse;
            if (data.meals) {
              await saveCachedMeals(data.meals);
              return data.meals;
            }
          }
        } catch (netErr) {
          console.warn("Fetch meals failed, reading IndexedDB fallback", netErr);
        }
      }
      return await getCachedMeals(date);
    },
    staleTime: 30_000,
  });
}

// ─── useMealMutations ─────────────────────────────────────────────────────────

export function useMealMutations() {
  const qc          = useQueryClient();
  const user        = useAuthStore((s) => s.user);
  const toast       = useToast();
  const { addMeal, updateMeal, removeMeal } = useMealStore();

  const goals       = user?.dailyGoals   ?? { calories: 2000, protein: 150, carbs: 250, fat: 65, fiber: 25, water: 2500 };
  const dailyBudget = user?.dailyBudget  ?? 0;
  const date        = todayDate();

  function invalidate() {
    qc.invalidateQueries({ queryKey: mealKeys.summary(date) });
    qc.invalidateQueries({ queryKey: mealKeys.list(date) });
    qc.invalidateQueries({ queryKey: ["analytics"] });
  }

  async function createOfflineMealLog(input: CreateMealInput): Promise<MealLog> {
    const cachedFoods = await getCachedFoods();
    const foodItem = cachedFoods.find((f) => f.id === input.foodId);
    
    const fallbackFood: Food = foodItem || {
      id: input.foodId,
      name: "Logged Item",
      brand: "",
      category: "Snacks",
      unit: "g",
      nutritionPer100g: { calories: 150, protein: 10, carbs: 20, fat: 5, fiber: 2 },
      defaultServing: 100,
      isCustom: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const calculated = calculateNutrition(fallbackFood.nutritionPer100g, input.weight);
    const offlineId = `off_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    return {
      id: offlineId,
      userId: user?.id ?? "local_user",
      food: fallbackFood,
      foodId: input.foodId,
      weight: input.weight,
      pricePaid: input.pricePaid,
      mealType: input.mealType,
      date: input.date ?? todayDate(),
      time: input.time ?? new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }),
      calculated,
      notes: input.notes,
      createdAt: now,
      updatedAt: now,
    };
  }

  // ── Create ────────────────────────────────────────────────────────────────

  const createMeal = useMutation({
    mutationFn: async (input: CreateMealInput): Promise<MealLog> => {
      if (typeof navigator !== "undefined" && navigator.onLine) {
        try {
          const res = await fetch("/api/meals", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify(input),
          });
          if (res.ok) {
            const data = (await res.json()) as MealResponse;
            if (data.success && data.meal) {
              await saveCachedMeal(data.meal);
              return data.meal;
            }
          }
        } catch (netErr) {
          console.warn("Create meal online request failed, queueing offline", netErr);
        }
      }

      const offlineMeal = await createOfflineMealLog(input);
      await saveCachedMeal(offlineMeal);
      await enqueueOfflineAction({
        type: "ADD",
        payload: { tempId: offlineMeal.id, ...input },
      });
      return offlineMeal;
    },
    onSuccess: (meal) => {
      addMeal(meal, goals, dailyBudget);
      invalidate();
      toast.success(`${meal.food?.name || "Meal"} logged successfully!`, "Meal Logged");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to log meal.", "Error");
    },
  });

  // ── Update ────────────────────────────────────────────────────────────────

  const editMeal = useMutation({
    mutationFn: async ({ id, ...input }: UpdateMealInput & { id: string }): Promise<MealLog> => {
      if (typeof navigator !== "undefined" && navigator.onLine) {
        try {
          const res = await fetch(`/api/meals/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify(input),
          });
          if (res.ok) {
            const data = (await res.json()) as MealResponse;
            if (data.success && data.meal) {
              await saveCachedMeal(data.meal);
              return data.meal;
            }
          }
        } catch (netErr) {
          console.warn("Edit meal online request failed, queueing offline", netErr);
        }
      }

      const currentMeals = await getCachedMeals(date);
      const existing = currentMeals.find((m) => m.id === id);

      const weight = input.weight ?? existing?.weight ?? 100;
      const food: Food = existing?.food ?? {
        id: "unknown",
        name: "Meal Item",
        brand: "",
        category: "Snacks",
        unit: "g",
        nutritionPer100g: { calories: 150, protein: 10, carbs: 20, fat: 5, fiber: 2 },
        defaultServing: 100,
        isCustom: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const calculated = calculateNutrition(food.nutritionPer100g, weight);
      const now = new Date().toISOString();

      const updatedMeal: MealLog = {
        id,
        userId: user?.id ?? "local_user",
        food,
        foodId: existing?.foodId ?? food.id,
        weight,
        pricePaid: input.pricePaid ?? existing?.pricePaid ?? 0,
        mealType: input.mealType ?? existing?.mealType ?? "Snack",
        date: input.date ?? existing?.date ?? todayDate(),
        time: input.time ?? existing?.time ?? "12:00",
        calculated,
        notes: input.notes !== undefined ? input.notes : existing?.notes,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };

      await saveCachedMeal(updatedMeal);
      await enqueueOfflineAction({
        type: "UPDATE",
        payload: { id, ...input },
      });

      return updatedMeal;
    },
    onSuccess: (meal) => {
      updateMeal(meal, goals, dailyBudget);
      invalidate();
      toast.success(`${meal.food?.name || "Meal"} updated!`, "Meal Updated");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to update meal.", "Error");
    },
  });

  // ── Duplicate ─────────────────────────────────────────────────────────────

  const duplicateMeal = useMutation({
    mutationFn: async (meal: MealLog): Promise<MealLog> => {
      const input: CreateMealInput = {
        foodId:    meal.foodId,
        weight:    meal.weight,
        pricePaid: meal.pricePaid,
        mealType:  meal.mealType,
        date:      todayDate(),
        time:      meal.time,
        notes:     meal.notes,
      };
      return await createMeal.mutateAsync(input);
    },
    onSuccess: (meal) => {
      addMeal(meal, goals, dailyBudget);
      invalidate();
      toast.success(`Duplicated ${meal.food?.name || "meal"}`, "Meal Duplicated");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to duplicate meal.", "Error");
    },
  });

  // ── Delete ────────────────────────────────────────────────────────────────

  const deleteMeal = useMutation({
    mutationFn: async (id: string): Promise<void> => {
      if (typeof navigator !== "undefined" && navigator.onLine) {
        try {
          const res = await fetch(`/api/meals/${id}`, {
            method: "DELETE",
            credentials: "include",
          });
          if (res.ok) {
            await deleteCachedMeal(id);
            return;
          }
        } catch (netErr) {
          console.warn("Delete meal online request failed, queueing offline", netErr);
        }
      }

      await deleteCachedMeal(id);
      await enqueueOfflineAction({
        type: "DELETE",
        payload: { id },
      });
    },
    onMutate: (id) => {
      removeMeal(id, goals, dailyBudget);
    },
    onError: () => {
      invalidate();
      toast.error("Could not delete meal.", "Error");
    },
    onSuccess: () => {
      invalidate();
      toast.info("Meal deleted.", "Removed");
    },
  });

  return { createMeal, editMeal, duplicateMeal, deleteMeal };
}
