"use client";

/**
 * store/use-meal-store.ts
 *
 * Zustand store for today's meal logs and daily summary.
 * Single source of truth for the dashboard, progress, sidebar, and meals pages.
 * All daily totals are strictly derived from the `meals` array.
 */

import { create } from "zustand";
import type { MealLog, DailySummary } from "@/types/meal";
import type { DailyGoals } from "@/types/auth";
import { useAuthStore } from "@/store/use-auth-store";
import { buildDailySummary, todayDate } from "@/lib/nutrition";

interface MealStoreState {
  meals: MealLog[];
  summary: DailySummary | null;
  date: string;               // "YYYY-MM-DD"
  status: "idle" | "loading" | "ready" | "error";
  addMealOpen: boolean;

  setMeals: (meals: MealLog[]) => void;
  setSummary: (summary: DailySummary) => void;
  setDate: (date: string) => void;
  setStatus: (status: MealStoreState["status"]) => void;
  setAddMealOpen: (open: boolean) => void;

  addMeal: (meal: MealLog, goals: DailyGoals, dailyBudget: number) => void;
  updateMeal: (updated: MealLog, goals: DailyGoals, dailyBudget: number) => void;
  removeMeal: (id: string, goals: DailyGoals, dailyBudget: number) => void;
  hydrate: (meals: MealLog[], summary: DailySummary) => void;
}

export const useMealStore = create<MealStoreState>((set, get) => ({
  meals: [],
  summary: null,
  date: todayDate(),
  status: "idle",
  addMealOpen: false,

  setMeals: (meals) => {
    const user = useAuthStore.getState().user;
    const goals = user?.dailyGoals ?? { calories: 2400, protein: 130, carbs: 250, fat: 65, fiber: 25, water: 2500 };
    const dailyBudget = user?.dailyBudget ?? 200;
    const summary = buildDailySummary(meals, goals, dailyBudget, get().date);
    set({ meals, summary, status: "ready" });
  },

  setSummary: (summary) => set({ summary }),
  setDate: (date) => set({ date }),
  setStatus: (status) => set({ status }),
  setAddMealOpen: (open) => set({ addMealOpen: open }),

  hydrate: (meals, summary) =>
    set({ meals, summary, status: "ready" }),

  addMeal: (meal, goals, dailyBudget) => {
    const meals = [...get().meals, meal];
    const summary = buildDailySummary(meals, goals, dailyBudget, get().date);
    set({ meals, summary, status: "ready" });
  },

  updateMeal: (updated, goals, dailyBudget) => {
    const meals = get().meals.map((m) => (m.id === updated.id ? updated : m));
    const summary = buildDailySummary(meals, goals, dailyBudget, get().date);
    set({ meals, summary, status: "ready" });
  },

  removeMeal: (id, goals, dailyBudget) => {
    const meals = get().meals.filter((m) => m.id !== id);
    const summary = buildDailySummary(meals, goals, dailyBudget, get().date);
    set({ meals, summary, status: "ready" });
  },
}));

export const selectTodayMeals    = (s: MealStoreState) => s.meals;
export const selectDailySummary  = (s: MealStoreState) => s.summary;
export const selectMealStatus    = (s: MealStoreState) => s.status;
export const selectAddMealOpen   = (s: MealStoreState) => s.addMealOpen;
