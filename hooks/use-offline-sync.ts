"use client";

import { useEffect, useState, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getOfflineQueue } from "@/lib/idb";
import { syncOfflineQueue } from "@/lib/offline-sync";
import { todayDate } from "@/lib/nutrition";
import { mealKeys } from "@/hooks/use-meals";

export function useOfflineSync() {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const qc = useQueryClient();

  const refreshPendingCount = useCallback(async () => {
    const queue = await getOfflineQueue();
    setPendingCount(queue.length);
  }, []);

  const triggerSync = useCallback(async () => {
    if (isSyncing || typeof navigator === "undefined" || !navigator.onLine) return;

    const queue = await getOfflineQueue();
    if (queue.length === 0) {
      setPendingCount(0);
      return;
    }

    setIsSyncing(true);
    try {
      const res = await syncOfflineQueue();
      if (res.syncedCount > 0) {
        setLastSyncedAt(new Date());
        const date = todayDate();
        qc.invalidateQueries({ queryKey: mealKeys.summary(date) });
        qc.invalidateQueries({ queryKey: mealKeys.list(date) });
        qc.invalidateQueries({ queryKey: ["analytics"] });
      }
    } catch (err) {
      console.error("Auto sync error:", err);
    } finally {
      setIsSyncing(false);
      await refreshPendingCount();
    }
  }, [isSyncing, qc, refreshPendingCount]);

  useEffect(() => {
    refreshPendingCount();

    const handleOnline = () => {
      setIsOnline(true);
      triggerSync();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Initial check on mount
    if (navigator.onLine) {
      triggerSync();
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [triggerSync, refreshPendingCount]);

  return {
    isOnline,
    pendingCount,
    isSyncing,
    lastSyncedAt,
    triggerSync,
    refreshPendingCount,
  };
}
