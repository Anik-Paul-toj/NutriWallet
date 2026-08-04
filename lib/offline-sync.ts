/**
 * lib/offline-sync.ts
 *
 * Synchronization engine for NutriWallet offline queue.
 * Flushes offline mutations to server endpoints when internet connectivity is active.
 */

import {
  getOfflineQueue,
  removeOfflineAction,
  deleteCachedMeal,
  saveCachedMeal,
} from "@/lib/idb";
import type { MealResponse } from "@/types/meal";

export interface SyncResult {
  syncedCount: number;
  failedCount: number;
  remainingCount: number;
}

export async function syncOfflineQueue(): Promise<SyncResult> {
  if (typeof window === "undefined" || !navigator.onLine) {
    return { syncedCount: 0, failedCount: 0, remainingCount: 0 };
  }

  const queue = await getOfflineQueue();
  if (queue.length === 0) {
    return { syncedCount: 0, failedCount: 0, remainingCount: 0 };
  }

  let syncedCount = 0;
  let failedCount = 0;

  for (const action of queue) {
    try {
      if (action.type === "ADD") {
        const { tempId, ...input } = action.payload;
        const res = await fetch("/api/meals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(input),
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data = (await res.json()) as MealResponse;
        if (data.success && data.meal) {
          // If temp ID was stored locally, clean up temp item and put real meal
          if (tempId) {
            await deleteCachedMeal(tempId);
          }
          await saveCachedMeal(data.meal);
          await removeOfflineAction(action.id);
          syncedCount++;
        } else {
          failedCount++;
          break; // stop loop if request rejected
        }
      } else if (action.type === "UPDATE") {
        const { id, ...dataInput } = action.payload;
        const res = await fetch(`/api/meals/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(dataInput),
        });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data = (await res.json()) as MealResponse;
        if (data.success && data.meal) {
          await saveCachedMeal(data.meal);
          await removeOfflineAction(action.id);
          syncedCount++;
        } else {
          failedCount++;
          break;
        }
      } else if (action.type === "DELETE") {
        const id = action.payload.id || action.payload;
        const res = await fetch(`/api/meals/${id}`, {
          method: "DELETE",
          credentials: "include",
        });

        if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`);

        await deleteCachedMeal(id);
        await removeOfflineAction(action.id);
        syncedCount++;
      }
    } catch (err) {
      console.warn("Sync failed for action", action, err);
      failedCount++;
      // Break on network errors to avoid hammering or out-of-order execution
      break;
    }
  }

  const remaining = await getOfflineQueue();
  return {
    syncedCount,
    failedCount,
    remainingCount: remaining.length,
  };
}
