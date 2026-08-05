/**
 * hooks/use-meals.ts
 *
 * Client-side React Query & Zustand hooks for Multi-Item Meal operations:
 * - useDailySummary  : fetch & store today's aggregated summary
 * - useMeals         : list user's meals for a date
 * - useMealMutations : create / update / duplicate / delete multi-item meals
 */

"use client";

import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useEffect } from "react";
import { useToast } from "@/providers/toast-provider";
import {
  getCachedMeals,
  saveCachedMeal,
  deleteCachedMeal,
  getCachedSummary,
  saveCachedSummary,
  enqueueOfflineAction,
  getCachedFoods,
} from "@/lib/idb";

import { useAuthStore } from "@/store/use-auth-store";
import { useMealStore } from "@/store/use-meal-store";
import { todayDate, buildDailySummary } from "@/lib/nutrition";
import type {
  MealLog,
  MealItem,
  DailySummary,
  CreateMealInput,
  UpdateMealInput,
  MealResponse,
  MealsResponse,
  DailySummaryResponse,
} from "@/types/meal";
import type { Food, FoodCategory, FoodUnit } from "@/types/food";

// ─── Query keys ───────────────────────────────────────────────────────────────

export const mealKeys = {
  all:     ["meals"]                  as const,
  summary: (date: string)             => ["meals", "summary", date] as const,
  list:    (date: string)             => ["meals", "list",    date] as const,
  detail:  (id: string)               => ["meals", "detail",  id]   as const,
};

// ─── Fetch helpers ────────────────────────────────────────────────────────────

async function fetchDailySummary(date: string): Promise<DailySummaryResponse> {
  if (typeof navigator !== "undefined" && navigator.onLine) {
    try {
      const res = await fetch(`/api/daily-summary?date=${date}`, { credentials: "include" });
      if (res.ok) {
        const data = (await res.json()) as DailySummaryResponse;
        if (data.summary) {
          await saveCachedSummary(data.summary);
        }
        return data;
      }
    } catch (netErr) {
      console.warn("Fetch summary online failed, using IndexedDB fallback", netErr);
    }
  }

  const cachedMeals = await getCachedMeals(date);
  const user = useAuthStore.getState().user;
  const goals = user?.dailyGoals ?? { calories: 2400, protein: 130, carbs: 250, fat: 65, fiber: 25, water: 2500 };
  const dailyBudget = user?.dailyBudget ?? 200;

  const summary = buildDailySummary(cachedMeals, goals, dailyBudget, date);

  return {
    success: true,
    summary,
    meals: cachedMeals,
  };
}

async function fetchMeals(date: string): Promise<MealsResponse> {
  if (typeof navigator !== "undefined" && navigator.onLine) {
    try {
      const res = await fetch(`/api/meals?date=${date}`, { credentials: "include" });
      if (res.ok) {
        const data = (await res.json()) as MealsResponse;
        return data;
      }
    } catch (netErr) {
      console.warn("Fetch meals online failed, using IndexedDB fallback", netErr);
    }
  }

  const cached = await getCachedMeals(date);
  return { success: true, meals: cached, total: cached.length };
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useDailySummary(date = todayDate()) {
  const setSummary = useMealStore((s) => s.setSummary);

  const query = useQuery({
    queryKey: mealKeys.summary(date),
    queryFn: () => fetchDailySummary(date),
    placeholderData: keepPreviousData,
    staleTime: 10 * 1000,
  });

  useEffect(() => {
    if (query.data?.summary) {
      setSummary(query.data.summary);
    }
  }, [query.data, setSummary]);

  return query;
}

export function useMeals(date = todayDate()) {
  const setMeals = useMealStore((s) => s.setMeals);

  const query = useQuery({
    queryKey: mealKeys.list(date),
    queryFn: () => fetchMeals(date),
    placeholderData: keepPreviousData,
    staleTime: 10 * 1000,
  });

  useEffect(() => {
    if (query.data?.meals) {
      setMeals(query.data.meals);
    }
  }, [query.data, setMeals]);

  return query;
}

// ─── Mutations ────────────────────────────────────────────────────────────────

export function useMealMutations() {
  const qc = useQueryClient();
  const toast = useToast();
  const user = useAuthStore((s) => s.user);

  const addMeal    = useMealStore((s) => s.addMeal);
  const updateMealStore = useMealStore((s) => s.updateMeal);
  const removeMeal = useMealStore((s) => s.removeMeal);

  const goals       = user?.dailyGoals   ?? { calories: 2400, protein: 130, carbs: 250, fat: 65, fiber: 25, water: 2500 };
  const dailyBudget = user?.dailyBudget  ?? 200;
  const date        = todayDate();

  function invalidate() {
    qc.invalidateQueries({ queryKey: mealKeys.summary(date) });
    qc.invalidateQueries({ queryKey: mealKeys.list(date) });
    qc.invalidateQueries({ queryKey: ["analytics"] });
    qc.invalidateQueries({ queryKey: ["progress"] });
  }

  async function createOfflineMealLog(input: CreateMealInput): Promise<MealLog> {
    const offlineId = `off_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    const items: MealItem[] = input.items as MealItem[];
    const totalCalories = items.reduce((s, i) => s + (i.nutrition?.calories || 0), 0);
    const totalProtein  = items.reduce((s, i) => s + (i.nutrition?.protein  || 0), 0);
    const totalCarbs    = items.reduce((s, i) => s + (i.nutrition?.carbs    || 0), 0);
    const totalFat      = items.reduce((s, i) => s + (i.nutrition?.fat      || 0), 0);
    const totalFiber    = items.reduce((s, i) => s + (i.nutrition?.fiber    || 0), 0);
    const totalCost     = items.reduce((s, i) => s + (i.pricePaid           || 0), 0);

    const firstItem = items[0];
    const fallbackFood: Partial<Food> = {
      id: firstItem?.foodId || "local_food",
      name: firstItem?.foodName || "Logged Meal",
      emoji: firstItem?.emoji || "🍽️",
      category: (firstItem?.category as FoodCategory) || "Protein",
      unit: (firstItem?.unit as FoodUnit) || "g",
      nutritionPer100g: firstItem?.nutrition || { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
      defaultServing: 100,
    };

    return {
      id: offlineId,
      userId: user?.id ?? "local_user",
      mealType: input.mealType,
      mealName: input.mealName,
      date: input.date ?? todayDate(),
      time: input.time ?? new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }),
      notes: input.notes,
      items,
      totalCalories,
      totalProtein,
      totalCarbs,
      totalFat,
      totalFiber,
      totalCost,

      // Legacy fallback properties
      food: fallbackFood,
      foodId: firstItem?.foodId || "local_food",
      weight: items.reduce((s, i) => s + (i.calculatedWeight || 0), 0),
      pricePaid: totalCost,
      calculated: { calories: totalCalories, protein: totalProtein, carbs: totalCarbs, fat: totalFat, fiber: totalFiber },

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
      toast.success(`${meal.mealType || "Meal"} logged successfully!`, "Meal Saved");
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

      const items: MealItem[] = (input.items as MealItem[]) || existing?.items || [];
      const totalCalories = items.reduce((s, i) => s + (i.nutrition?.calories || 0), 0);
      const totalProtein  = items.reduce((s, i) => s + (i.nutrition?.protein  || 0), 0);
      const totalCarbs    = items.reduce((s, i) => s + (i.nutrition?.carbs    || 0), 0);
      const totalFat      = items.reduce((s, i) => s + (i.nutrition?.fat      || 0), 0);
      const totalFiber    = items.reduce((s, i) => s + (i.nutrition?.fiber    || 0), 0);
      const totalCost     = items.reduce((s, i) => s + (i.pricePaid           || 0), 0);

      const now = new Date().toISOString();

      const updatedMeal: MealLog = {
        id,
        userId: user?.id ?? "local_user",
        mealType: input.mealType ?? existing?.mealType ?? "Lunch",
        mealName: input.mealName ?? existing?.mealName,
        date: input.date ?? existing?.date ?? todayDate(),
        time: input.time ?? existing?.time ?? "12:00",
        notes: input.notes !== undefined ? input.notes : existing?.notes,
        items,
        totalCalories,
        totalProtein,
        totalCarbs,
        totalFat,
        totalFiber,
        totalCost,

        food: existing?.food,
        foodId: existing?.foodId || "local_food",
        weight: items.reduce((s, i) => s + (i.calculatedWeight || 0), 0),
        pricePaid: totalCost,
        calculated: { calories: totalCalories, protein: totalProtein, carbs: totalCarbs, fat: totalFat, fiber: totalFiber },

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
      updateMealStore(meal, goals, dailyBudget);
      invalidate();
      toast.success(`${meal.mealType || "Meal"} updated!`, "Meal Updated");
    },
    onError: (err: any) => {
      toast.error(err?.message || "Failed to update meal.", "Error");
    },
  });

  // ── Duplicate ─────────────────────────────────────────────────────────────

  const duplicateMeal = useMutation({
    mutationFn: async (meal: MealLog): Promise<MealLog> => {
      const input: CreateMealInput = {
        mealType: meal.mealType,
        mealName: meal.mealName ? `${meal.mealName} (Copy)` : undefined,
        date: todayDate(),
        time: meal.time,
        notes: meal.notes,
        items: meal.items.map((i) => ({
          foodId: i.foodId,
          foodName: i.foodName,
          emoji: i.emoji,
          category: i.category,
          quantity: i.quantity,
          unit: i.unit,
          measurement: i.measurement,
          calculatedWeight: i.calculatedWeight,
          pricePaid: i.pricePaid,
          nutrition: i.nutrition,
        })),
      };
      return await createMeal.mutateAsync(input);
    },
    onSuccess: (meal) => {
      addMeal(meal, goals, dailyBudget);
      invalidate();
      toast.success(`Duplicated ${meal.mealType || "meal"}`, "Meal Duplicated");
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

  return { createMeal, editMeal, updateMeal: editMeal, duplicateMeal, deleteMeal };
}
