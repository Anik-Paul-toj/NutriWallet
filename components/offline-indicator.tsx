"use client";

import { WifiOff, RefreshCw, CheckCircle2 } from "lucide-react";
import { useOfflineSync } from "@/hooks/use-offline-sync";

export function OfflineIndicator() {
  const { isOnline, pendingCount, isSyncing, triggerSync } = useOfflineSync();

  if (isOnline && pendingCount === 0 && !isSyncing) {
    return null;
  }

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,440px)] animate-in fade-in slide-in-from-top-4 duration-300">
      {!isOnline ? (
        <div className="glass-card flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5 border border-amber-500/30 bg-amber-950/40 text-amber-200 shadow-lg backdrop-blur-xl">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
            <WifiOff className="h-4 w-4 shrink-0 text-amber-400 animate-pulse" />
            <span>
              Offline mode active
              {pendingCount > 0 && ` • ${pendingCount} pending change${pendingCount > 1 ? "s" : ""}`}
            </span>
          </div>
          <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
            Local Store
          </span>
        </div>
      ) : isSyncing ? (
        <div className="glass-card flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5 border border-purple-500/30 bg-purple-950/40 text-purple-200 shadow-lg backdrop-blur-xl">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
            <RefreshCw className="h-4 w-4 shrink-0 animate-spin text-purple-400" />
            <span>Synchronizing offline changes...</span>
          </div>
        </div>
      ) : pendingCount > 0 ? (
        <div className="glass-card flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5 border border-cyan-500/30 bg-cyan-950/40 text-cyan-200 shadow-lg backdrop-blur-xl">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-cyan-400" />
            <span>{pendingCount} item{pendingCount > 1 ? "s" : ""} queued to sync</span>
          </div>
          <button
            type="button"
            onClick={triggerSync}
            className="rounded-lg bg-cyan-500/20 px-2.5 py-1 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/30"
          >
            Sync Now
          </button>
        </div>
      ) : null}
    </div>
  );
}
