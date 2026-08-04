"use client";

/**
 * hooks/use-analytics.ts
 *
 * TanStack Query hook that drives the Analytics dashboard.
 * Manages the active date range, fetches from /api/analytics,
 * and exposes a typed AnalyticsData object.
 */

import { useState, useMemo, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { todayDate } from "@/lib/nutrition";
import type { AnalyticsData, AnalyticsResponse, DateRange, DateRangeKey } from "@/types/analytics";

// ─── Pre-built range presets ──────────────────────────────────────────────────

function nDaysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

export function buildRange(key: DateRangeKey, customFrom?: string, customTo?: string): DateRange {
  const today = todayDate();
  const presets: Record<Exclude<DateRangeKey, "custom">, DateRange> = {
    today: { key: "today", label: "Today",        from: today,          to: today },
    "7d":  { key: "7d",    label: "Last 7 days",  from: nDaysAgo(6),    to: today },
    "30d": { key: "30d",   label: "Last 30 days", from: nDaysAgo(29),   to: today },
    "90d": { key: "90d",   label: "Last 90 days", from: nDaysAgo(89),   to: today },
    "365d":{ key: "365d",  label: "Last year",    from: nDaysAgo(364),  to: today },
  };

  if (key === "custom") {
    const f = customFrom ?? nDaysAgo(29);
    const t = customTo   ?? today;
    return { key: "custom", label: `${f} → ${t}`, from: f, to: t };
  }

  return presets[key];
}

// ─── Preset list for the UI ───────────────────────────────────────────────────

export const DATE_RANGE_PRESETS: Array<{ key: DateRangeKey; label: string }> = [
  { key: "today", label: "Today" },
  { key: "7d",    label: "7 days" },
  { key: "30d",   label: "30 days" },
  { key: "90d",   label: "90 days" },
  { key: "365d",  label: "1 year" },
  { key: "custom",label: "Custom" },
];

// ─── Hook ─────────────────────────────────────────────────────────────────────

interface UseAnalyticsReturn {
  data: AnalyticsData | null;
  isLoading: boolean;
  isError: boolean;
  range: DateRange;
  setRange: (key: DateRangeKey, customFrom?: string, customTo?: string) => void;
  customFrom: string;
  customTo: string;
  setCustomFrom: (v: string) => void;
  setCustomTo: (v: string) => void;
  refetch: () => void;
}

export function useAnalytics(): UseAnalyticsReturn {
  const [rangeKey, setRangeKey]     = useState<DateRangeKey>("today");
  const [customFrom, setCustomFrom] = useState(nDaysAgo(29));
  const [customTo, setCustomTo]     = useState(todayDate());

  const range = useMemo(
    () => buildRange(rangeKey, customFrom, customTo),
    [rangeKey, customFrom, customTo],
  );

  const setRange = useCallback(
    (key: DateRangeKey, cf?: string, ct?: string) => {
      setRangeKey(key);
      if (key === "custom") {
        if (cf) setCustomFrom(cf);
        if (ct) setCustomTo(ct);
      }
    },
    [],
  );

  const { data: raw, isFetching, isError, refetch } = useQuery({
    queryKey: ["analytics", range.from, range.to],
    queryFn: async (): Promise<AnalyticsData> => {
      const params = new URLSearchParams({
        from:  range.from,
        to:    range.to,
        range: range.key,
      });
      const res = await fetch(`/api/analytics?${params}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to load analytics");
      const json = (await res.json()) as AnalyticsResponse;
      if (!json.success || !json.data) throw new Error(json.message ?? "No data");
      return json.data;
    },
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
  });

  return {
    data: raw ?? null,
    isLoading: isFetching,
    isError,
    range,
    setRange,
    customFrom,
    customTo,
    setCustomFrom,
    setCustomTo,
    refetch,
  };
}
