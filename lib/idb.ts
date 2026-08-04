/**
 * lib/idb.ts
 *
 * Lightweight IndexedDB helper for NutriWallet offline storage.
 * Stores meals, daily summaries, food database, and pending offline mutations queue.
 */

import type { MealLog, DailySummary } from "@/types/meal";
import type { Food } from "@/types/food";

const DB_NAME = "nutriwallet_db";
const DB_VERSION = 1;

export interface OfflineAction {
  id: string; // unique operation ID
  type: "ADD" | "UPDATE" | "DELETE";
  payload: any;
  timestamp: number;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      return reject(new Error("IndexedDB is not supported in this environment"));
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains("meals")) {
        db.createObjectStore("meals", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("dailySummary")) {
        db.createObjectStore("dailySummary", { keyPath: "date" });
      }
      if (!db.objectStoreNames.contains("foods")) {
        db.createObjectStore("foods", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("offlineQueue")) {
        db.createObjectStore("offlineQueue", { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// ─── Meals ───────────────────────────────────────────────────────────────────

export async function getCachedMeals(date?: string): Promise<MealLog[]> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction("meals", "readonly");
      const store = tx.objectStore("meals");
      const request = store.getAll();
      request.onsuccess = () => {
        let results: MealLog[] = request.result || [];
        if (date) {
          results = results.filter((m) => m.date === date);
        }
        resolve(results);
      };
      request.onerror = () => resolve([]);
    });
  } catch (err) {
    console.error("IDB getCachedMeals error:", err);
    return [];
  }
}

export async function saveCachedMeals(meals: MealLog[]): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction("meals", "readwrite");
    const store = tx.objectStore("meals");
    for (const meal of meals) {
      store.put(meal);
    }
  } catch (err) {
    console.error("IDB saveCachedMeals error:", err);
  }
}

export async function saveCachedMeal(meal: MealLog): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction("meals", "readwrite");
    tx.objectStore("meals").put(meal);
  } catch (err) {
    console.error("IDB saveCachedMeal error:", err);
  }
}

export async function deleteCachedMeal(id: string): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction("meals", "readwrite");
    tx.objectStore("meals").delete(id);
  } catch (err) {
    console.error("IDB deleteCachedMeal error:", err);
  }
}

// ─── Daily Summary ────────────────────────────────────────────────────────────

export async function getCachedSummary(date: string): Promise<DailySummary | null> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction("dailySummary", "readonly");
      const store = tx.objectStore("dailySummary");
      const request = store.get(date);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => resolve(null);
    });
  } catch (err) {
    console.error("IDB getCachedSummary error:", err);
    return null;
  }
}

export async function saveCachedSummary(summary: DailySummary): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction("dailySummary", "readwrite");
    tx.objectStore("dailySummary").put(summary);
  } catch (err) {
    console.error("IDB saveCachedSummary error:", err);
  }
}

// ─── Foods ───────────────────────────────────────────────────────────────────

export async function getCachedFoods(): Promise<Food[]> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction("foods", "readonly");
      const store = tx.objectStore("foods");
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => resolve([]);
    });
  } catch (err) {
    console.error("IDB getCachedFoods error:", err);
    return [];
  }
}

export async function saveCachedFoods(foods: Food[]): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction("foods", "readwrite");
    const store = tx.objectStore("foods");
    for (const food of foods) {
      store.put(food);
    }
  } catch (err) {
    console.error("IDB saveCachedFoods error:", err);
  }
}

// ─── Offline Queue ───────────────────────────────────────────────────────────

export async function getOfflineQueue(): Promise<OfflineAction[]> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction("offlineQueue", "readonly");
      const store = tx.objectStore("offlineQueue");
      const request = store.getAll();
      request.onsuccess = () => {
        const items: OfflineAction[] = request.result || [];
        items.sort((a, b) => a.timestamp - b.timestamp);
        resolve(items);
      };
      request.onerror = () => resolve([]);
    });
  } catch (err) {
    console.error("IDB getOfflineQueue error:", err);
    return [];
  }
}

export async function enqueueOfflineAction(action: Omit<OfflineAction, "id" | "timestamp"> & { id?: string }): Promise<OfflineAction> {
  const fullAction: OfflineAction = {
    id: action.id || `offline_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    type: action.type,
    payload: action.payload,
    timestamp: Date.now(),
  };

  try {
    const db = await openDB();
    const tx = db.transaction("offlineQueue", "readwrite");
    tx.objectStore("offlineQueue").put(fullAction);
  } catch (err) {
    console.error("IDB enqueueOfflineAction error:", err);
  }

  return fullAction;
}

export async function removeOfflineAction(id: string): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction("offlineQueue", "readwrite");
    tx.objectStore("offlineQueue").delete(id);
  } catch (err) {
    console.error("IDB removeOfflineAction error:", err);
  }
}

export async function clearOfflineQueue(): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction("offlineQueue", "readwrite");
    tx.objectStore("offlineQueue").clear();
  } catch (err) {
    console.error("IDB clearOfflineQueue error:", err);
  }
}
