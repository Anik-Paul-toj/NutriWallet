"use client";

/**
 * store/use-meal-store.ts
 *
 * Zustand store for today's meal logs and daily summary.
 * Single source of truth for the dashboard and meals page.
 * Optimistic updates keep the UI instant.
 */

import { create } from "zustand";
import type { MealLog, DailySummary } from "@/types/meal";
import type { DailyGoals } from "@/types/auth";
import { buildDailySummary, todayDate } from "@/lib/nutrition";

// ─── State shape ──────────────────────────────────────────────────────────────

interface MealStoreState {
  // Data
  meals: MealLog[];
  summary: DailySummary | null;
  date: string;               // "YYYY-MM-DD" — which day is loaded
  status: "idle" | "loading" | "ready" | "error";
  addMealOpen: boolean;       // controls the Add Meal modal

  // Setters
  setMeals: (meals: MealLog[]) => void;
  setSummary: (summary: DailySummary) => void;
  setDate: (date: string) => void;
  setStatus: (status: MealStoreState["status"]) => void;
  setAddMealOpen: (open: boolean) => void;

  // Optimistic CRUD (immediately reflect in store; API call is separate)
  addMeal: (meal: MealLog, goals: DailyGoals, dailyBudget: number) => void;
  updateMeal: (updated: MealLog, goals: DailyGoals, dailyBudget: number) => void;
  removeMeal: (id: string, goals: DailyGoals, dailyBudget: number) => void;

  // Load from API response
  hydrate: (meals: MealLog[], summary: DailySummary) => void;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useMealStore = create<MealStoreState>((set, get) => ({
  meals: [],
  summary: null,
  date: todayDate(),
  status: "idle",
  addMealOpen: false,

  setMeals:      (meals)   => set({ meals }),
  setSummary:    (summary) => set({ summary }),
  setDate:       (date)    => set({ date }),
  setStatus:     (status)  => set({ status }),
  setAddMealOpen:(open)    => set({ addMealOpen: open }),

  hydrate: (meals, summary) =>
    set({ meals, summary, status: "ready" }),

  addMeal: (meal, goals, dailyBudget) => {
    const meals = [...get().meals, meal];
    const summary = buildDailySummary(meals, goals, dailyBudget, get().date);
    set({ meals, summary });
  },

  updateMeal: (updated, goals, dailyBudget) => {
    const meals = get().meals.map((m) => (m.id === updated.id ? updated : m));
    const summary = buildDailySummary(meals, goals, dailyBudget, get().date);
    set({ meals, summary });
  },

  removeMeal: (id, goals, dailyBudget) => {
    const meals = get().meals.filter((m) => m.id !== id);
    const summary = buildDailySummary(meals, goals, dailyBudget, get().date);
    set({ meals, summary });
  },
}));

// ─── Selectors ────────────────────────────────────────────────────────────────

export const selectTodayMeals    = (s: MealStoreState) => s.meals;
export const selectDailySummary  = (s: MealStoreState) => s.summary;
export const selectMealStatus    = (s: MealStoreState) => s.status;
export const selectAddMealOpen   = (s: MealStoreState) => s.addMealOpen;
