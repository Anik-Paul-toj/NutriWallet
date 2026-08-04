"use client";

/**
 * features/analytics/analytics-view.tsx
 *
 * Full analytics dashboard — real MongoDB data, Recharts charts,
 * date range filters, auto-generated insights, CSV export.
 */

import { useMemo, useState, lazy, Suspense } from "react";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  PieChart, Pie, Cell, ComposedChart,
  CartesianGrid, XAxis, YAxis, Tooltip, Legend,
  ResponsiveContainer,
} from "recharts";
import { Download, TrendingUp, TrendingDown, Minus, Calendar } from "lucide-react";

import { GlassCard } from "@/components/glass-card";
import { Button } from "@/components/button";
import { LoadingSkeleton } from "@/components/loading-skeleton";
import { Input } from "@/components/input";
import { useAuthStore } from "@/store/use-auth-store";
import { useAnalytics, DATE_RANGE_PRESETS } from "@/hooks/use-analytics";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import type { AnalyticsChartPoint, AnalyticsInsight, FoodFrequency } from "@/types/analytics";


// ─── Design tokens ────────────────────────────────────────────────────────────

const CHART_THEME = {
  violet: { stroke: "#7c5cff", fill: "rgba(124,92,255,0.18)" },
  cyan:   { stroke: "#68d7ff", fill: "rgba(104,215,255,0.18)" },
  mint:   { stroke: "#43e59c", fill: "rgba(67,229,156,0.18)"  },
  amber:  { stroke: "#f59e0b", fill: "rgba(245,158,11,0.18)"  },
  rose:   { stroke: "#f43f5e", fill: "rgba(244,63,94,0.18)"   },
} as const;

const TOOLTIP_STYLE = {
  contentStyle: {
    background: "rgba(8,8,16,0.94)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 16,
    color: "#fff",
    fontSize: 12,
  },
  labelStyle: { color: "rgba(255,255,255,0.6)", marginBottom: 4 },
};

const PIE_COLORS = ["#7c5cff","#68d7ff","#43e59c","#f59e0b","#f43f5e","#a78bfa","#34d399","#fb923c"];

// ─── Shared primitives ────────────────────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="text-xs uppercase tracking-[0.3em] text-white/50">{children}</div>;
}

function ChartShell({ title, subtitle, children, height = 240 }: {
  title: string; subtitle?: string; children: React.ReactNode; height?: number;
}) {
  return (
    <GlassCard className="space-y-4">
      <div>
        {subtitle && <SectionLabel>{subtitle}</SectionLabel>}
        <h3 className="mt-1 text-lg font-semibold text-white">{title}</h3>
      </div>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          {children as React.ReactElement}
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}


function StatCard({ label, value, sub, trend }: {
  label: string; value: string; sub?: string;
  trend?: "up" | "down" | "flat";
}) {
  return (
    <GlassCard className="space-y-2">
      <SectionLabel>{label}</SectionLabel>
      <div className="font-display text-3xl font-semibold text-white">{value}</div>
      {sub && (
        <div className="flex items-center gap-1.5 text-xs text-white/55">
          {trend === "up"   && <TrendingUp  size={12} className="text-emerald-400" />}
          {trend === "down" && <TrendingDown size={12} className="text-rose-400" />}
          {trend === "flat" && <Minus        size={12} className="text-white/40" />}
          {sub}
        </div>
      )}
    </GlassCard>
  );
}

function InsightCard({ insight }: { insight: AnalyticsInsight }) {
  const border = insight.type === "success"
    ? "border-emerald-500/25 bg-emerald-500/8"
    : insight.type === "warning"
    ? "border-amber-500/25 bg-amber-500/8"
    : "border-violet-500/25 bg-violet-500/8";
  const label = insight.type === "success"
    ? "text-emerald-300"
    : insight.type === "warning"
    ? "text-amber-300"
    : "text-violet-300";
  return (
    <div className={`rounded-2xl border px-4 py-4 ${border}`}>
      <div className={`text-[10px] uppercase tracking-[0.25em] ${label}`}>{insight.label}</div>
      <div className="mt-1.5 text-sm font-semibold text-white">{insight.title}</div>
      <div className="mt-1 text-xs leading-5 text-white/60">{insight.description}</div>
    </div>
  );
}

function FoodRow({ food, rank }: { food: FoodFrequency; rank: number }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/8 bg-white/4 px-3 py-2.5">
      <span className="text-xs font-mono text-white/30 w-4 shrink-0">{rank}</span>
      <span className="text-lg shrink-0">{food.emoji}</span>
      <div className="flex-1 min-w-0">
        <div className="truncate text-sm font-medium text-white">{food.foodName}</div>
        <div className="text-xs text-white/45">{food.category} · {food.count}×</div>
      </div>
      <div className="text-right shrink-0">
        <div className="text-sm font-semibold text-white">₹{formatNumber(food.avgCost, 0)}</div>
        <div className="text-[10px] text-white/40">{formatNumber(food.totalProtein, 1)}g pro</div>
      </div>
    </div>
  );
}


// ─── CSV export ───────────────────────────────────────────────────────────────

function exportCSV(points: AnalyticsChartPoint[], filename: string) {
  const headers = ["Date","Calories","Protein(g)","Carbs(g)","Fat(g)","Fiber(g)","Cost(₹)","Meals"];
  const rows = points.map((p) =>
    [p.date, p.calories, p.protein, p.carbs, p.fat, p.fiber, p.cost, p.mealsCount].join(","),
  );
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── Date range picker ────────────────────────────────────────────────────────

function DateRangePicker({
  activeKey, onSelect, customFrom, customTo, setCustomFrom, setCustomTo,
}: {
  activeKey: string;
  onSelect: (k: Parameters<ReturnType<typeof useAnalytics>["setRange"]>[0]) => void;
  customFrom: string; customTo: string;
  setCustomFrom: (v: string) => void; setCustomTo: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {DATE_RANGE_PRESETS.map((p) => (
        <Button
          key={p.key}
          size="sm"
          variant={activeKey === p.key ? "primary" : "secondary"}
          onClick={() => onSelect(p.key)}
        >
          {p.label}
        </Button>
      ))}
      {activeKey === "custom" && (
        <div className="flex items-center gap-2 ml-1">
          <Calendar size={14} className="text-white/40 shrink-0" />
          <Input
            type="date"
            value={customFrom}
            onChange={(e) => setCustomFrom(e.target.value)}
            className="h-8 w-36 text-xs"
          />
          <span className="text-white/40 text-xs">→</span>
          <Input
            type="date"
            value={customTo}
            onChange={(e) => setCustomTo(e.target.value)}
            className="h-8 w-36 text-xs"
          />
        </div>
      )}
    </div>
  );
}


// ─── Skeleton loading state ───────────────────────────────────────────────────

function AnalyticsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <LoadingSkeleton key={i} className="h-28" />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <LoadingSkeleton className="h-72" />
        <LoadingSkeleton className="h-72" />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <LoadingSkeleton key={i} className="h-48" />
        ))}
      </div>
    </div>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────

function AnalyticsEmpty({ range }: { range: string }) {
  return (
    <div className="glass-card flex flex-col items-center justify-center rounded-[28px] py-20 text-center">
      <div className="text-5xl">📊</div>
      <h3 className="mt-5 text-xl font-semibold text-white">No meals logged {range}</h3>
      <p className="mt-2 max-w-sm text-sm text-white/55">
        Start logging meals on the Meals page and your analytics will appear here automatically.
      </p>
    </div>
  );
}


// ─── Main view ────────────────────────────────────────────────────────────────

export function AnalyticsView() {
  const user = useAuthStore((s) => s.user);
  const {
    data, isLoading, isError, refetch, range, setRange, customFrom, customTo, setCustomFrom, setCustomTo,
  } = useAnalytics();

  const [activeTab, setActiveTab] = useState<"nutrition" | "budget" | "food" | "body">("nutrition");

  const hasData = (data?.totalMeals ?? 0) > 0;

  if (!user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white/80" />
      </div>
    );
  }

  return (
    <div className="space-y-6 px-4 py-4 md:px-6 lg:px-8 lg:py-8">

      {/* ── Header ── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <SectionLabel>Analytics</SectionLabel>
          <h1 className="mt-2 font-display text-4xl font-semibold text-white">
            Nutrition &amp; budget intelligence
          </h1>
          <p className="mt-1 text-sm text-white/55">
            Real data from your meal logs. Everything updates as you log meals.
          </p>
        </div>
        {hasData && data && (
          <Button
            variant="secondary"
            size="sm"
            leadingIcon={<Download size={14} />}
            onClick={() =>
              exportCSV(data.chartPoints, `nutriwallet-${range.from}-${range.to}.csv`)
            }
          >
            Export CSV
          </Button>
        )}
      </div>

      {/* ── Date range filters ── */}
      <DateRangePicker
        activeKey={range.key}
        onSelect={setRange}
        customFrom={customFrom}
        customTo={customTo}
        setCustomFrom={setCustomFrom}
        setCustomTo={setCustomTo}
      />

      {isLoading ? (
        <AnalyticsSkeleton />
      ) : isError ? (
        <div className="glass-card flex flex-col items-center justify-center rounded-[28px] py-16 text-center">
          <div className="text-4xl">⚠️</div>
          <h3 className="mt-4 text-lg font-semibold text-white">Could not load analytics</h3>
          <p className="mt-2 text-sm text-white/55 max-w-sm">
            Session may have expired. Try refreshing the page.
          </p>
          <Button className="mt-5" size="sm" onClick={() => refetch()}>Retry</Button>
        </div>
      ) : !hasData ? (
        <AnalyticsEmpty range={range.label.toLowerCase()} />
      ) : (
        <AnalyticsContent
          data={data!}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          user={user}
        />
      )}
    </div>
  );
}


// ─── Content (only rendered when data exists) ─────────────────────────────────

function AnalyticsContent({
  data, activeTab, setActiveTab, user,
}: {
  data: ReturnType<typeof useAnalytics>["data"] & object;
  activeTab: string;
  setActiveTab: (t: "nutrition" | "budget" | "food" | "body") => void;
  user: import("@/types/auth").PublicUser;
}) {
  const TABS: Array<{ key: "nutrition" | "budget" | "food" | "body"; label: string }> = [
    { key: "nutrition", label: "Nutrition" },
    { key: "budget",    label: "Budget" },
    { key: "food",      label: "Foods" },
    { key: "body",      label: "Body" },
  ];

  return (
    <div className="space-y-6">
      {/* ── Summary bar ── */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active days"
          value={String(data.activeDays)}
          sub={`${data.totalMeals} meals logged`}
        />
        <StatCard
          label="Avg daily calories"
          value={`${formatNumber(data.nutrition.avgCalories, 0)} kcal`}
          sub={`Goal: ${formatNumber(user.dailyGoals.calories, 0)} kcal`}
          trend={data.nutrition.avgCalories >= user.dailyGoals.calories * 0.85 ? "up" : "down"}
        />
        <StatCard
          label="Total spent"
          value={`₹${formatNumber(data.budget.totalSpent, 0)}`}
          sub={`Avg ₹${formatNumber(data.budget.avgDailySpend, 0)}/day`}
        />
        <StatCard
          label="Protein goal"
          value={formatPercent(data.nutrition.proteinGoalCompletionPct)}
          sub={`${data.nutrition.daysMetProteinGoal} of ${data.nutrition.daysTracked} days`}
          trend={data.nutrition.proteinGoalCompletionPct >= 70 ? "up" : data.nutrition.proteinGoalCompletionPct >= 40 ? "flat" : "down"}
        />
      </div>

      {/* ── Insights ── */}
      {data.insights.length > 0 && (
        <div className="space-y-3">
          <SectionLabel>Insights</SectionLabel>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {data.insights.map((ins) => (
              <InsightCard key={ins.id} insight={ins} />
            ))}
          </div>
        </div>
      )}

      {/* ── Tab nav ── */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              activeTab === t.key
                ? "bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white shadow-glow"
                : "text-white/55 hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Tab content ── */}
      {activeTab === "nutrition" && <NutritionTab data={data} goals={user.dailyGoals} />}
      {activeTab === "budget"    && <BudgetTab    data={data} user={user} />}
      {activeTab === "food"      && <FoodTab      data={data} />}
      {activeTab === "body"      && <BodyTab      data={data} />}
    </div>
  );
}


// ─── Nutrition tab ────────────────────────────────────────────────────────────

function NutritionTab({
  data, goals,
}: {
  data: NonNullable<ReturnType<typeof useAnalytics>["data"]>;
  goals: import("@/types/auth").DailyGoals;
}) {
  return (
    <div className="space-y-6">
      {/* Stat row */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Avg Protein"  value={`${formatNumber(data.nutrition.avgProtein, 1)}g`}  sub={`Goal: ${goals.protein}g`} />
        <StatCard label="Avg Carbs"    value={`${formatNumber(data.nutrition.avgCarbs,   1)}g`}  sub={`Goal: ${goals.carbs}g`} />
        <StatCard label="Avg Fat"      value={`${formatNumber(data.nutrition.avgFat,     1)}g`}  sub={`Goal: ${goals.fat}g`} />
        <StatCard label="Avg Fiber"    value={`${formatNumber(data.nutrition.avgFiber,   1)}g`}  sub={`Goal: ${goals.fiber}g`} />
      </div>

      {/* Calories trend */}
      <ChartShell title="Calories trend" subtitle="Daily intake" height={240}>
        <ComposedChart data={data.chartPoints}>
          <CartesianGrid stroke="rgba(255,255,255,0.07)" vertical={false} />
          <XAxis dataKey="label" stroke="rgba(255,255,255,0.4)" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
          <YAxis stroke="rgba(255,255,255,0.4)" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
          <Tooltip {...TOOLTIP_STYLE} />
          <Area type="monotone" dataKey="calories" stroke={CHART_THEME.violet.stroke} fill={CHART_THEME.violet.fill} strokeWidth={2} name="Calories" />
          <Line type="monotone" dataKey="caloriesGoalPct" stroke={CHART_THEME.cyan.stroke} strokeWidth={1.5} strokeDasharray="4 3" dot={false} name="Goal %" yAxisId={0} />
        </ComposedChart>
      </ChartShell>

      {/* Macros */}
      <div className="grid gap-4 xl:grid-cols-2">
        <ChartShell title="Protein trend" subtitle="Grams per day" height={220}>
          <AreaChart data={data.chartPoints}>
            <CartesianGrid stroke="rgba(255,255,255,0.07)" vertical={false} />
            <XAxis dataKey="label" stroke="rgba(255,255,255,0.4)" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
            <YAxis stroke="rgba(255,255,255,0.4)" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
            <Tooltip {...TOOLTIP_STYLE} />
            <Area type="monotone" dataKey="protein" stroke={CHART_THEME.mint.stroke} fill={CHART_THEME.mint.fill} strokeWidth={2} name="Protein (g)" />
          </AreaChart>
        </ChartShell>

        <ChartShell title="Carbs vs Fat vs Fiber" subtitle="Daily macros" height={220}>
          <BarChart data={data.chartPoints}>
            <CartesianGrid stroke="rgba(255,255,255,0.07)" vertical={false} />
            <XAxis dataKey="label" stroke="rgba(255,255,255,0.4)" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
            <YAxis stroke="rgba(255,255,255,0.4)" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
            <Tooltip {...TOOLTIP_STYLE} />
            <Legend wrapperStyle={{ fontSize: 11, color: "rgba(255,255,255,0.6)" }} />
            <Bar dataKey="carbs"  name="Carbs"  stackId="a" fill={CHART_THEME.cyan.stroke}  radius={[0,0,0,0]} />
            <Bar dataKey="fat"    name="Fat"    stackId="a" fill={CHART_THEME.amber.stroke} radius={[0,0,0,0]} />
            <Bar dataKey="fiber"  name="Fiber"  stackId="a" fill={CHART_THEME.mint.stroke}  radius={[4,4,0,0]} />
          </BarChart>
        </ChartShell>
      </div>

      {/* Goal completion summary */}
      <GlassCard className="space-y-4">
        <SectionLabel>Goal completion</SectionLabel>
        <h3 className="text-lg font-semibold text-white">How often you hit your targets</h3>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Calories",  pct: data.nutrition.caloriesGoalCompletionPct, color: "bg-violet-500" },
            { label: "Protein",   pct: data.nutrition.proteinGoalCompletionPct,  color: "bg-emerald-500" },
          ].map((g) => (
            <div key={g.label} className="space-y-1.5">
              <div className="flex justify-between text-xs text-white/60">
                <span>{g.label}</span>
                <span className="font-medium text-white">{formatPercent(g.pct)}</span>
              </div>
              <div className="h-2 rounded-full bg-white/10">
                <div
                  className={`h-2 rounded-full ${g.color} transition-all`}
                  style={{ width: `${Math.min(100, g.pct)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
}


// ─── Budget tab ───────────────────────────────────────────────────────────────

function BudgetTab({
  data, user,
}: {
  data: NonNullable<ReturnType<typeof useAnalytics>["data"]>;
  user: import("@/types/auth").PublicUser;
}) {
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total spent"         value={`₹${formatNumber(data.budget.totalSpent, 0)}`}     sub="this period" />
        <StatCard label="Avg daily spend"     value={`₹${formatNumber(data.budget.avgDailySpend, 0)}`}  sub={`Budget: ₹${user.dailyBudget}/day`} />
        <StatCard label="Avg meal cost"       value={`₹${formatNumber(data.budget.avgMealCost, 0)}`}    sub={`${data.totalMeals} meals`} />
        <StatCard label="Cost / g protein"    value={`₹${data.budget.costPerGramProtein.toFixed(2)}`}   sub="efficiency" trend={data.budget.costPerGramProtein < 3 ? "up" : "down"} />
      </div>

      <ChartShell title="Daily spending" subtitle="₹ per day" height={240}>
        <BarChart data={data.chartPoints}>
          <CartesianGrid stroke="rgba(255,255,255,0.07)" vertical={false} />
          <XAxis dataKey="label" stroke="rgba(255,255,255,0.4)" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
          <YAxis stroke="rgba(255,255,255,0.4)" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
          <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [`₹${v.toFixed(2)}`, "Spent"]} />
          {user.dailyBudget > 0 && (
            <Line type="monotone" dataKey={() => user.dailyBudget} stroke={CHART_THEME.rose.stroke}
              strokeDasharray="4 3" strokeWidth={1.5} dot={false} name="Budget" />
          )}
          <Bar dataKey="cost" name="Spent (₹)" radius={[6,6,0,0]} fill={CHART_THEME.amber.stroke} />
        </BarChart>
      </ChartShell>

      <div className="grid gap-4 xl:grid-cols-2">
        <ChartShell title="Budget utilisation %" subtitle="vs daily target" height={220}>
          <AreaChart data={data.chartPoints}>
            <CartesianGrid stroke="rgba(255,255,255,0.07)" vertical={false} />
            <XAxis dataKey="label" stroke="rgba(255,255,255,0.4)" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
            <YAxis domain={[0, 120]} stroke="rgba(255,255,255,0.4)" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
            <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [`${v.toFixed(1)}%`, "Usage"]} />
            <Area type="monotone" dataKey="budgetPct" stroke={CHART_THEME.amber.stroke} fill={CHART_THEME.amber.fill} strokeWidth={2} name="Budget %" />
          </AreaChart>
        </ChartShell>

        <GlassCard className="space-y-4">
          <SectionLabel>Budget breakdown</SectionLabel>
          <div className="space-y-3">
            {[
              { label: "Most expensive day",  value: data.budget.mostExpensiveDay  ? `${data.budget.mostExpensiveDay} · ₹${formatNumber(data.budget.mostExpensiveDayAmount, 0)}` : "—" },
              { label: "Cheapest day",        value: data.budget.cheapestDay       ? `${data.budget.cheapestDay} · ₹${formatNumber(data.budget.cheapestDayAmount, 0)}`       : "—" },
              { label: "Budget utilisation",  value: formatPercent(data.budget.budgetUtilizationPct) },
              { label: "Remaining monthly",   value: `₹${formatNumber(data.budget.remainingMonthlyBudget, 0)}` },
            ].map((r) => (
              <div key={r.label} className="flex justify-between gap-4 text-sm">
                <span className="text-white/55">{r.label}</span>
                <span className="font-medium text-white">{r.value}</span>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}


// ─── Food tab ─────────────────────────────────────────────────────────────────

function FoodTab({ data }: { data: NonNullable<ReturnType<typeof useAnalytics>["data"]> }) {
  return (
    <div className="space-y-6">
      {/* Key food stats */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {data.food.mostEaten && (
          <StatCard label="Most eaten" value={`${data.food.mostEaten.emoji} ${data.food.mostEaten.foodName}`} sub={`${data.food.mostEaten.count} times`} />
        )}
        {data.food.mostExpensive && (
          <StatCard label="Most expensive" value={`${data.food.mostExpensive.emoji} ${data.food.mostExpensive.foodName}`} sub={`₹${formatNumber(data.food.mostExpensive.avgCost, 0)} avg`} />
        )}
        {data.food.highestProtein && (
          <StatCard label="Best protein source" value={`${data.food.highestProtein.emoji} ${data.food.highestProtein.foodName}`} sub={`${formatNumber(data.food.highestProtein.totalProtein, 1)}g total`} />
        )}
        {data.food.cheapest && (
          <StatCard label="Most affordable" value={`${data.food.cheapest.emoji} ${data.food.cheapest.foodName}`} sub={`₹${formatNumber(data.food.cheapest.avgCost, 0)} avg`} />
        )}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {/* Top foods list */}
        <GlassCard className="space-y-3">
          <SectionLabel>Top foods this period</SectionLabel>
          <h3 className="text-lg font-semibold text-white">Most logged</h3>
          <div className="space-y-2">
            {data.food.topFoods.map((f, i) => (
              <FoodRow key={f.foodId} food={f} rank={i + 1} />
            ))}
            {data.food.topFoods.length === 0 && (
              <p className="py-4 text-center text-sm text-white/40">No food data yet</p>
            )}
          </div>
        </GlassCard>

        {/* Meal type breakdown */}
        <div className="space-y-4">
          <ChartShell title="Meal type distribution" subtitle="% of total meals" height={200}>
            <PieChart>
              <Pie
                data={data.food.mealTypeBreakdown}
                dataKey="count"
                nameKey="type"
                cx="50%"
                cy="50%"
                outerRadius={80}
                label={({ type, pct }: { type: string; pct: number }) => `${type} ${pct.toFixed(0)}%`}
                labelLine={false}
              >
                {data.food.mealTypeBreakdown.map((_, i) => (
                  <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip {...TOOLTIP_STYLE} formatter={(v: number, name: string) => [v, name]} />
            </PieChart>
          </ChartShell>

          {data.food.categoryBreakdown.length > 0 && (
            <ChartShell title="Calories by category" subtitle="Food groups" height={200}>
              <PieChart>
                <Pie
                  data={data.food.categoryBreakdown}
                  dataKey="calories"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={75}
                >
                  {data.food.categoryBreakdown.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [`${v.toFixed(0)} kcal`, "Calories"]} />
                <Legend wrapperStyle={{ fontSize: 11, color: "rgba(255,255,255,0.6)" }} />
              </PieChart>
            </ChartShell>
          )}
        </div>
      </div>
    </div>
  );
}


// ─── Body tab ─────────────────────────────────────────────────────────────────

function BodyTab({ data }: { data: NonNullable<ReturnType<typeof useAnalytics>["data"]> }) {
  const b = data.body;

  if (!b.currentWeight && !b.targetWeight && !b.height) {
    return (
      <div className="glass-card flex flex-col items-center justify-center rounded-[28px] py-16 text-center">
        <div className="text-4xl">⚖️</div>
        <h3 className="mt-4 text-lg font-semibold text-white">No body data yet</h3>
        <p className="mt-2 max-w-sm text-sm text-white/55">
          Add your current weight, target weight, and height in your Profile to see body analytics.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {b.currentWeight && (
          <StatCard label="Current weight" value={`${b.currentWeight} kg`} />
        )}
        {b.targetWeight && (
          <StatCard label="Target weight" value={`${b.targetWeight} kg`} sub={b.weightToLose ? `${b.weightToLose} kg to go` : "Goal reached!"} trend={b.weightToLose ? "down" : "up"} />
        )}
        {b.height && (
          <StatCard label="Height" value={`${b.height} cm`} />
        )}
        {b.bmi !== null && (
          <StatCard
            label="BMI"
            value={b.bmi.toFixed(1)}
            sub={b.bmiCategory ?? ""}
            trend={b.bmi < 25 ? "up" : "down"}
          />
        )}
      </div>

      {b.currentWeight && b.targetWeight && (
        <GlassCard className="space-y-4">
          <SectionLabel>Weight journey</SectionLabel>
          <h3 className="text-lg font-semibold text-white">Progress towards goal</h3>
          <div className="space-y-3">
            <div className="flex justify-between text-sm text-white/55">
              <span>Current: {b.currentWeight} kg</span>
              <span>Target: {b.targetWeight} kg</span>
            </div>
            <div className="h-3 rounded-full bg-white/10">
              <div
                className="h-3 rounded-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    b.currentWeight <= b.targetWeight
                      ? 100
                      : Math.max(5, ((b.currentWeight - (b.weightToLose ?? 0)) / b.currentWeight) * 100),
                  )}%`,
                }}
              />
            </div>
            {b.weightToLose !== null && b.weightToLose > 0 && (
              <p className="text-sm text-white/55">
                {b.weightToLose} kg remaining to reach your goal of {b.targetWeight} kg.
              </p>
            )}
            {b.bmi !== null && (
              <div className="mt-2 rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="text-xs text-white/45 mb-1">BMI Classification</div>
                <div className="text-sm text-white">
                  <strong>{b.bmiCategory}</strong> — BMI {b.bmi.toFixed(1)}
                  {b.bmiCategory === "Normal weight" && " ✓ Healthy range"}
                </div>
              </div>
            )}
          </div>
        </GlassCard>
      )}
    </div>
  );
}
