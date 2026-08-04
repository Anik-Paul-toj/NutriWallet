/**
 * hooks/use-foods.ts
 *
 * Client-side hook for the Food Master Database with IndexedDB caching & offline search support.
 * - useFood        : fetch a single food by id
 * - useFoods       : fetch paginated food list with optional category filter
 * - useFoodSearch  : debounced live search with TanStack Query and IndexedDB fallback
 * - useFoodMutations : create / update / delete custom foods
 */

"use client";

import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { useState, useEffect, useRef } from "react";
import { getCachedFoods, saveCachedFoods } from "@/lib/idb";
import type { Food, FoodsResponse, FoodResponse, CreateFoodInput, UpdateFoodInput } from "@/types/food";

// ─── Query keys ───────────────────────────────────────────────────────────────

export const foodKeys = {
  all:      ["foods"]                                   as const,
  list:     (category?: string, page = 1)              => ["foods", "list", category, page] as const,
  search:   (q: string, category?: string)             => ["foods", "search", q, category]  as const,
  detail:   (id: string)                               => ["foods", "detail", id]           as const,
};

// ─── Fetch helpers ────────────────────────────────────────────────────────────

async function fetchFoods(
  category?: string,
  page = 1,
  limit = 50,
): Promise<FoodsResponse> {
  if (typeof navigator !== "undefined" && navigator.onLine) {
    try {
      const params = new URLSearchParams();
      if (category) params.set("category", category);
      params.set("page", String(page));
      params.set("limit", String(limit));

      const res = await fetch(`/api/foods?${params}`, { credentials: "include" });
      if (res.ok) {
        const data = (await res.json()) as FoodsResponse;
        if (data.foods && data.foods.length > 0) {
          await saveCachedFoods(data.foods);
        }
        return data;
      }
    } catch (netErr) {
      console.warn("Fetch foods failed, using IndexedDB fallback", netErr);
    }
  }

  // Offline fallback
  const cached = await getCachedFoods();
  const filtered = category && category !== "all"
    ? cached.filter((f) => f.category === category)
    : cached;

  const start = (page - 1) * limit;
  const pageItems = filtered.slice(start, start + limit);

  return {
    success: true,
    foods: pageItems,
    total: filtered.length,
  };
}

async function searchFoods(q: string, category?: string): Promise<Food[]> {
  if (!q.trim()) return [];

  if (typeof navigator !== "undefined" && navigator.onLine) {
    try {
      const params = new URLSearchParams({ q });
      if (category) params.set("category", category);

      const res = await fetch(`/api/foods/search?${params}`, { credentials: "include" });
      if (res.ok) {
        const data = (await res.json()) as FoodsResponse;
        if (data.foods && data.foods.length > 0) {
          await saveCachedFoods(data.foods);
        }
        return data.foods ?? [];
      }
    } catch (netErr) {
      console.warn("Search foods failed, using IndexedDB fallback", netErr);
    }
  }

  // Offline search fallback
  const cached = await getCachedFoods();
  const queryLower = q.toLowerCase();

  return cached.filter((item) => {
    const matchesName = item.name.toLowerCase().includes(queryLower);
    const matchesBrand = item.brand ? item.brand.toLowerCase().includes(queryLower) : false;
    const matchesCategory = category && category !== "all" ? item.category === category : true;
    return (matchesName || matchesBrand) && matchesCategory;
  });
}

async function fetchFoodById(id: string): Promise<Food> {
  if (typeof navigator !== "undefined" && navigator.onLine) {
    try {
      const res = await fetch(`/api/foods/${id}`, { credentials: "include" });
      if (res.ok) {
        const data = (await res.json()) as FoodResponse;
        if (data.food) return data.food;
      }
    } catch (netErr) {
      console.warn("Fetch food by id online failed", netErr);
    }
  }

  const cached = await getCachedFoods();
  const found = cached.find((f) => f.id === id);
  if (found) return found;

  throw new Error("Food not found");
}

// ─── useFoods ─────────────────────────────────────────────────────────────────

export function useFoods(category?: string, page = 1) {
  return useQuery({
    queryKey: foodKeys.list(category, page),
    queryFn: () => fetchFoods(category, page),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
  });
}

// ─── useFood ──────────────────────────────────────────────────────────────────

export function useFood(id: string | null) {
  return useQuery({
    queryKey: foodKeys.detail(id ?? ""),
    queryFn: () => fetchFoodById(id!),
    enabled: Boolean(id),
    staleTime: 5 * 60 * 1000,
  });
}

// ─── useFoodSearch ────────────────────────────────────────────────────────────

export function useFoodSearch(debounceMs = 300) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, debounceMs);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [query, debounceMs]);

  const { data: results = [], isFetching: isSearching } = useQuery({
    queryKey: foodKeys.search(debouncedQuery),
    queryFn: () => searchFoods(debouncedQuery),
    enabled: debouncedQuery.length >= 1,
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  });

  return { results, isSearching, query, setQuery, debouncedQuery };
}

// ─── useFoodMutations ─────────────────────────────────────────────────────────

export function useFoodMutations() {
  const qc = useQueryClient();

  function invalidateFoods() {
    qc.invalidateQueries({ queryKey: foodKeys.all });
  }

  const createFood = useMutation({
    mutationFn: async (input: CreateFoodInput): Promise<Food> => {
      const res = await fetch("/api/foods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(input),
      });
      const data = (await res.json()) as FoodResponse;
      if (!data.success || !data.food) throw new Error(data.message ?? "Failed to create food");
      return data.food;
    },
    onSuccess: invalidateFoods,
  });

  const updateFood = useMutation({
    mutationFn: async ({ id, ...input }: UpdateFoodInput & { id: string }): Promise<Food> => {
      const res = await fetch(`/api/foods/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(input),
      });
      const data = (await res.json()) as FoodResponse;
      if (!data.success || !data.food) throw new Error(data.message ?? "Failed to update food");
      return data.food;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: foodKeys.detail(vars.id) });
      invalidateFoods();
    },
  });

  const deleteFood = useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const res = await fetch(`/api/foods/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = (await res.json()) as { success: boolean; message?: string };
      if (!data.success) throw new Error(data.message ?? "Failed to delete food");
    },
    onSuccess: invalidateFoods,
  });

  return { createFood, updateFood, deleteFood };
}
