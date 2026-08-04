"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ChevronDown, Copy, Loader2, Pencil, Plus,
  Search, Sparkles, Trash2, UtensilsCrossed, X,
} from "lucide-react";

import { Button } from "@/components/button";
import { GlassCard } from "@/components/glass-card";
import { Input } from "@/components/input";
import { Modal } from "@/components/modal";
import { Drawer } from "@/components/drawer";
import { EmptyState } from "@/components/empty-state";
import { LoadingSkeleton } from "@/components/loading-skeleton";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useFoods, useFoodSearch, useFoodMutations } from "@/hooks/use-foods";
import { useMealMutations } from "@/hooks/use-meals";
import { useMealStore, selectTodayMeals } from "@/store/use-meal-store";
import { createFoodSchema, type CreateFoodSchema } from "@/lib/validations/food";
import { AddMealModal } from "@/features/meals/add-meal-modal";
import { todayDate } from "@/lib/nutrition";
import type { Food, FoodCategory } from "@/types/food";
import type { MealLog } from "@/types/meal";

// ─── Constants ────────────────────────────────────────────────────────────────

const CATEGORIES: FoodCategory[] = [
  "Protein", "Grains", "Vegetables", "Fruits",
  "Dairy", "Legumes", "Nuts & Seeds", "Beverages", "Snacks", "Custom",
];

const ACCENT: Record<FoodCategory, string> = {
  "Protein":      "from-violet-500/70 via-fuchsia-400/50 to-violet-300/30",
  "Grains":       "from-amber-500/70 via-yellow-400/50 to-orange-300/30",
  "Vegetables":   "from-emerald-500/70 via-green-400/50 to-lime-300/30",
  "Fruits":       "from-pink-500/70 via-rose-400/50 to-orange-300/30",
  "Dairy":        "from-cyan-500/70 via-sky-400/50 to-blue-300/30",
  "Legumes":      "from-orange-500/70 via-amber-400/50 to-yellow-300/30",
  "Nuts & Seeds": "from-yellow-600/70 via-amber-500/50 to-orange-300/30",
  "Beverages":    "from-blue-500/70 via-cyan-400/50 to-teal-300/30",
  "Snacks":       "from-fuchsia-500/70 via-purple-400/50 to-pink-300/30",
  "Custom":       "from-indigo-500/70 via-violet-400/50 to-cyan-300/30",
};

const MEAL_TYPE_EMOJI: Record<string, string> = {
  Breakfast: "🌅",
  Lunch: "☀️",
  Dinner: "🌙",
  Snack: "🍎",
};

// ─── Shared helpers ───────────────────────────────────────────────────────────

function NutriBadge({ label, value, unit }: { label: string; value: number; unit: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-center">
      <span className="text-[10px] uppercase tracking-[0.2em] text-white/45">{label}</span>
      <span className="text-sm font-semibold text-white">
        {value % 1 === 0 ? value : value.toFixed(1)}
        <span className="ml-0.5 text-xs font-normal text-white/50">{unit}</span>
      </span>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/7 p-3">
      <div className="text-[10px] uppercase tracking-[0.25em] text-white/50">{label}</div>
      <div className="mt-1.5 text-sm font-semibold text-white">{value}</div>
    </div>
  );
}

// ─── Food Database Tab ────────────────────────────────────────────────────────

function FoodCard({ food, onClick }: { food: Food; onClick: (f: Food) => void }) {
  const n = food.nutritionPer100g;
  return (
    <GlassCard interactive className="overflow-hidden p-0">
      <div
        role="button" tabIndex={0}
        onClick={() => onClick(food)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onClick(food); }}
        className="block w-full cursor-pointer text-left"
      >
        <div className={`h-16 bg-gradient-to-br ${ACCENT[food.category]}`}>
          <div className="flex h-full items-end gap-2 p-3">
            {food.emoji && <span className="text-xl">{food.emoji}</span>}
            <span className="rounded-full border border-white/20 bg-black/25 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.25em] text-white/90 backdrop-blur-sm">
              {food.category}
            </span>
            {food.isCustom && (
              <span className="rounded-full border border-violet-400/40 bg-violet-500/20 px-2 py-0.5 text-[10px] uppercase tracking-[0.2em] text-violet-300">
                Custom
              </span>
            )}
          </div>
        </div>
        <div className="space-y-3 p-4">
          <div>
            {food.brand && (
              <div className="mb-0.5 text-[11px] uppercase tracking-[0.25em] text-white/40">{food.brand}</div>
            )}
            <h3 className="font-semibold leading-snug text-white">{food.name}</h3>
            <p className="mt-0.5 text-xs text-white/50">Default serving: {food.defaultServing}{food.unit}</p>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <NutriBadge label="Cal"     value={n.calories} unit="kcal" />
            <NutriBadge label="Protein" value={n.protein}  unit="g" />
            <NutriBadge label="Carbs"   value={n.carbs}    unit="g" />
          </div>
        </div>
      </div>
    </GlassCard>
  );
}

function FoodDetail({ food, onLogMeal }: { food: Food; onLogMeal: (food: Food) => void }) {
  const n = food.nutritionPer100g;
  return (
    <div className="space-y-5">
      {food.brand && (
        <div className="text-xs uppercase tracking-[0.3em] text-white/45">{food.brand}</div>
      )}
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="mb-3 text-xs uppercase tracking-[0.3em] text-white/50">Nutrition per 100{food.unit}</div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Stat label="Calories" value={`${n.calories} kcal`} />
          <Stat label="Protein"  value={`${n.protein}g`} />
          <Stat label="Carbs"    value={`${n.carbs}g`} />
          <Stat label="Fat"      value={`${n.fat}g`} />
          <Stat label="Fiber"    value={`${n.fiber}g`} />
          <Stat label="Serving"  value={`${food.defaultServing}${food.unit}`} />
        </div>
      </div>
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="mb-3 text-xs uppercase tracking-[0.3em] text-white/50">Per default serving ({food.defaultServing}{food.unit})</div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Stat label="Calories" value={`${((n.calories * food.defaultServing) / 100).toFixed(1)} kcal`} />
          <Stat label="Protein"  value={`${((n.protein  * food.defaultServing) / 100).toFixed(1)}g`} />
          <Stat label="Carbs"    value={`${((n.carbs    * food.defaultServing) / 100).toFixed(1)}g`} />
          <Stat label="Fat"      value={`${((n.fat      * food.defaultServing) / 100).toFixed(1)}g`} />
          <Stat label="Fiber"    value={`${((n.fiber    * food.defaultServing) / 100).toFixed(1)}g`} />
        </div>
      </div>
      <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/60">
        <Sparkles className="h-4 w-4 shrink-0 text-violet-300" />
        {food.isCustom ? "This is a custom food you created." : "From the NutriWallet master food database."}
      </div>
      <Button className="w-full" onClick={() => onLogMeal(food)} leadingIcon={<Plus size={15} />}>
        Log this food
      </Button>
    </div>
  );
}

function AddFoodForm({ onSuccess, onClose }: { onSuccess: () => void; onClose: () => void }) {
  const { createFood } = useFoodMutations();
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors } } = useForm<CreateFoodSchema>({
    resolver: zodResolver(createFoodSchema),
    defaultValues: { category: "Custom", unit: "g", defaultServing: 100, nutritionPer100g: { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 } },
  });
  async function onSubmit(data: CreateFoodSchema) {
    setServerError(null);
    try { await createFood.mutateAsync(data); onSuccess(); }
    catch (err) { setServerError(err instanceof Error ? err.message : "Failed to create food"); }
  }
  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError && <div role="alert" className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">{serverError}</div>}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-white/65">Food name *</label>
          <Input placeholder="e.g. My Protein Shake" {...register("name")} />
          {errors.name && <p className="text-xs text-rose-400">{errors.name.message}</p>}
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-white/65">Brand (optional)</label>
          <Input placeholder="e.g. Homemade" {...register("brand")} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-white/65">Category *</label>
          <div className="relative">
            <select {...register("category")} className="nw-input h-11 w-full appearance-none rounded-full pr-8 text-sm">
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-white/65">Unit *</label>
          <div className="relative">
            <select {...register("unit")} className="nw-input h-11 w-full appearance-none rounded-full pr-8 text-sm">
              {["g", "ml", "piece", "cup", "tbsp", "tsp"].map(u => <option key={u} value={u}>{u}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-white/65">Default serving *</label>
          <Input type="number" placeholder="100" {...register("defaultServing")} />
        </div>
      </div>
      <div>
        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-white/55">Nutrition per 100g / 100ml *</div>
        <div className="grid gap-2 sm:grid-cols-5">
          {(["calories", "protein", "carbs", "fat", "fiber"] as const).map((key) => (
            <div key={key} className="space-y-1">
              <label className="text-[10px] font-medium capitalize text-white/50">{key}{key === "calories" ? " (kcal)" : " (g)"}</label>
              <Input type="number" step="0.01" placeholder="0" {...register(`nutritionPer100g.${key}`)} />
            </div>
          ))}
        </div>
      </div>
      <div className="flex justify-end gap-3 pt-1">
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={createFood.isPending} leadingIcon={createFood.isPending ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}>
          {createFood.isPending ? "Creating…" : "Create food"}
        </Button>
      </div>
    </form>
  );
}

function FoodDatabaseTab() {
  const [activeCategory, setActiveCategory] = useState<FoodCategory | "All">("All");
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [addFoodOpen, setAddFoodOpen]   = useState(false);
  const [logFoodOpen, setLogFoodOpen]   = useState(false);
  const [foodToLog, setFoodToLog]       = useState<Food | null>(null);

  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const { results, isSearching, query, setQuery, debouncedQuery } = useFoodSearch(300);
  const { data: listData, isLoading: isListLoading } = useFoods(activeCategory === "All" ? undefined : activeCategory);

  const isSearchMode   = debouncedQuery.length >= 1;
  const displayedFoods = isSearchMode ? results : (listData?.foods ?? []);
  const isLoading      = isSearchMode ? isSearching : isListLoading;

  function handleLogMeal(food: Food) {
    setSelectedFood(null);
    setFoodToLog(food);
    setLogFoodOpen(true);
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 xl:grid-cols-[1fr_auto] xl:items-center">
        <div>
          <h2 className="font-display text-2xl font-semibold text-white">Food database</h2>
          <p className="mt-1 text-sm text-white/55">Browse or search foods. All nutrition calculated automatically.</p>
        </div>
        <Button size="md" onClick={() => setAddFoodOpen(true)} leadingIcon={<Plus size={15} />}>Add custom food</Button>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
        <Input type="search" placeholder="Search foods — Chicken, Rice, Paneer…" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-10 pr-10" />
        {query && <button type="button" onClick={() => setQuery("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors"><X size={15} /></button>}
      </div>

      {!isSearchMode && (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant={activeCategory === "All" ? "primary" : "secondary"} onClick={() => setActiveCategory("All")}>All</Button>
          {CATEGORIES.map((cat) => (
            <Button key={cat} size="sm" variant={activeCategory === cat ? "primary" : "secondary"} onClick={() => setActiveCategory(cat)}>{cat}</Button>
          ))}
        </div>
      )}

      {isSearchMode && (
        <div className="flex items-center gap-2 text-sm text-white/50">
          {isSearching ? <><Loader2 size={14} className="animate-spin" /> Searching…</> : <>{displayedFoods.length} result{displayedFoods.length !== 1 ? "s" : ""} for &ldquo;{debouncedQuery}&rdquo;</>}
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <LoadingSkeleton key={i} className="h-56" />)}
        </div>
      ) : displayedFoods.length === 0 ? (
        <EmptyState title="No foods found" description={isSearchMode ? `No results for "${debouncedQuery}". Try adding it as a custom food.` : "Try a different category."} actionLabel="Add custom food" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {displayedFoods.map((food) => <FoodCard key={food.id} food={food} onClick={setSelectedFood} />)}
        </div>
      )}

      {/* Food detail */}
      {isDesktop ? (
        <Modal open={Boolean(selectedFood)} onClose={() => setSelectedFood(null)} title={selectedFood?.name ?? ""}>
          {selectedFood && <FoodDetail food={selectedFood} onLogMeal={handleLogMeal} />}
        </Modal>
      ) : (
        <Drawer open={Boolean(selectedFood)} onClose={() => setSelectedFood(null)} title={selectedFood?.name ?? ""}>
          {selectedFood && <FoodDetail food={selectedFood} onLogMeal={handleLogMeal} />}
        </Drawer>
      )}

      {/* Add custom food */}
      <Modal open={addFoodOpen} onClose={() => setAddFoodOpen(false)} title="Add Custom Food">
        <AddFoodForm onSuccess={() => setAddFoodOpen(false)} onClose={() => setAddFoodOpen(false)} />
      </Modal>

      {/* Log meal from food detail */}
      <Modal open={logFoodOpen} onClose={() => { setLogFoodOpen(false); setFoodToLog(null); }} title="Log a Meal">
        {foodToLog && <AddMealModal onClose={() => { setLogFoodOpen(false); setFoodToLog(null); }} />}
      </Modal>
    </div>
  );
}

// ─── Meal History Tab ─────────────────────────────────────────────────────────

function MealHistoryCard({ meal }: { meal: MealLog }) {
  const { deleteMeal, duplicateMeal } = useMealMutations();
  const c = meal.calculated;
  return (
    <GlassCard className="space-y-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-2xl shrink-0">{meal.food?.emoji ?? "🍽️"}</span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="truncate text-sm font-semibold text-white">{meal.food?.name}</h3>
              <span className="shrink-0 text-lg">{MEAL_TYPE_EMOJI[meal.mealType] ?? "🍽️"}</span>
              <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-white/55">{meal.mealType}</span>
            </div>
            <div className="mt-0.5 text-xs text-white/45">{meal.date} · {meal.time}</div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" onClick={() => duplicateMeal.mutate(meal)} disabled={duplicateMeal.isPending} className="rounded-full p-1.5 text-white/40 hover:bg-white/10 hover:text-white/80 transition-colors" aria-label="Duplicate"><Copy size={13} /></button>
          <button type="button" onClick={() => deleteMeal.mutate(meal.id)} disabled={deleteMeal.isPending} className="rounded-full p-1.5 text-white/40 hover:bg-rose-500/20 hover:text-rose-400 transition-colors" aria-label="Delete"><Trash2 size={13} /></button>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        <NutriBadge label="Cal"     value={Math.round(c.calories)} unit="kcal" />
        <NutriBadge label="Protein" value={parseFloat(c.protein.toFixed(1))} unit="g" />
        <NutriBadge label="Weight"  value={meal.weight}             unit="g" />
        <NutriBadge label="Cost"    value={meal.pricePaid}          unit="₹" />
      </div>
    </GlassCard>
  );
}

function MealHistoryTab({ onAddMeal }: { onAddMeal: () => void }) {
  const meals = useMealStore(selectTodayMeals);
  const c = meals.reduce(
    (acc, m) => ({
      cal:  acc.cal  + m.calculated.calories,
      pro:  acc.pro  + m.calculated.protein,
      cost: acc.cost + m.pricePaid,
    }),
    { cal: 0, pro: 0, cost: 0 },
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-white">Today&apos;s meals</h2>
          <p className="mt-1 text-sm text-white/55">
            {todayDate()} · {meals.length} meal{meals.length !== 1 ? "s" : ""} · {Math.round(c.cal)} kcal · {c.pro.toFixed(1)}g protein · ₹{c.cost.toFixed(2)} spent
          </p>
        </div>
        <Button size="sm" onClick={onAddMeal} leadingIcon={<Plus size={14} />}>Add meal</Button>
      </div>

      {meals.length === 0 ? (
        <EmptyState
          title="No meals logged today"
          description="Search from the food database, pick a food, enter the weight and price, and your nutrition is calculated automatically."
          actionLabel="Log first meal"
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {meals.map((meal) => <MealHistoryCard key={meal.id} meal={meal} />)}
        </div>
      )}
    </div>
  );
}

// ─── Main view ────────────────────────────────────────────────────────────────

export function MealsView() {
  const [activeTab, setActiveTab] = useState<"history" | "database">("history");
  const [addMealOpen, setAddMealOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  return (
    <div className="space-y-6 px-4 py-4 md:px-6 lg:px-8 lg:py-8">
      {/* Header */}
      <div>
        <div className="text-xs uppercase tracking-[0.3em] text-white/55">Meals</div>
        <h1 className="mt-2 font-display text-4xl font-semibold text-white">
          Log meals, track nutrition
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/60">
          Select food → enter weight → nutrition calculated automatically. You never type calories.
        </p>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-2">
        <Button
          size="sm"
          variant={activeTab === "history" ? "primary" : "secondary"}
          onClick={() => setActiveTab("history")}
          leadingIcon={<UtensilsCrossed size={14} />}
        >
          Today&apos;s meals
        </Button>
        <Button
          size="sm"
          variant={activeTab === "database" ? "primary" : "secondary"}
          onClick={() => setActiveTab("database")}
          leadingIcon={<Search size={14} />}
        >
          Food database
        </Button>
      </div>

      {/* Tab content */}
      {activeTab === "history" ? (
        <MealHistoryTab onAddMeal={() => setAddMealOpen(true)} />
      ) : (
        <FoodDatabaseTab />
      )}

      {/* Add Meal modal (opened from history tab) */}
      {isDesktop ? (
        <Modal open={addMealOpen} onClose={() => setAddMealOpen(false)} title="Log a Meal">
          <AddMealModal onClose={() => setAddMealOpen(false)} />
        </Modal>
      ) : (
        <Drawer open={addMealOpen} onClose={() => setAddMealOpen(false)} title="Log a Meal">
          <AddMealModal onClose={() => setAddMealOpen(false)} />
        </Drawer>
      )}
    </div>
  );
}
