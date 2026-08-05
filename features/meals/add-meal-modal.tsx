"use client";

/**
 * features/meals/add-meal-modal.tsx
 *
 * Production-ready Multi-Item Meal Builder for NutriWallet.
 * Features:
 *   - Build multi-item meals (e.g. Lunch with Rice, Chicken Breast, Dal, Soya Chunks)
 *   - Continuous Local Draft Auto-Save & Recovery ("You have an unfinished Lunch draft")
 *   - In-builder Food Search & Measurement Configurator
 *   - Edit quantity, measurement, cost, or remove food items before saving
 *   - Sticky Action Bar displaying live animated totals (Calories, Protein, Carbs, Fat, Fiber, Cost)
 *   - Edit & Duplicate existing meals with 1 click
 */

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check, ChevronDown, Loader2, Search, X, ArrowLeft, Plus, Trash2, Edit3, Sparkles, RefreshCw, Flame, ShieldAlert, CreditCard,
} from "lucide-react";

import { Button } from "@/components/button";
import { Input } from "@/components/input";
import { MeasurementInput } from "@/components/measurement-input";
import { useFoodSearch } from "@/hooks/use-foods";
import { useMealMutations } from "@/hooks/use-meals";
import { calculateNutrition, calculateFoodCost, previewNutrition, currentTime, todayDate } from "@/lib/nutrition";
import { MEAL_TYPES, type MealType, type MealItem, type MealLog } from "@/types/meal";
import type { Food } from "@/types/food";

const DRAFT_KEY = "nutriwallet_meal_draft";

export interface MealDraft {
  mealType: MealType;
  mealName?: string;
  date: string;
  time: string;
  notes?: string;
  items: MealItem[];
}

function FoodSearchStep({ onSelect }: { onSelect: (food: Food) => void }) {
  const { results, isSearching, query, setQuery, debouncedQuery } = useFoodSearch(250);

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-display text-lg font-bold text-white">Search food database</h3>
        <p className="mt-0.5 text-xs text-white/50">
          Find items from the 130+ master food database
        </p>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
        <Input
          autoFocus
          type="search"
          placeholder="Rice, Chicken, Eggs, Paneer, Dal, Oats, Milk…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-10 pr-10"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className="space-y-2 pr-1 max-h-72 overflow-y-auto custom-scrollbar">
        {isSearching ? (
          <div className="flex items-center justify-center py-8 text-white/40 text-xs">
            <Loader2 size={16} className="animate-spin mr-2" /> Searching database…
          </div>
        ) : debouncedQuery && results.length === 0 ? (
          <div className="py-8 text-center text-xs text-white/45">
            No foods found for &ldquo;{debouncedQuery}&rdquo;
          </div>
        ) : results.length > 0 ? (
          results.map((food) => (
            <motion.div
              key={food.id}
              whileTap={{ scale: 0.98 }}
              role="button"
              tabIndex={0}
              onClick={() => onSelect(food)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") onSelect(food); }}
              className="flex cursor-pointer items-center gap-3 rounded-2xl border border-white/8 bg-white/5 p-3 transition hover:bg-white/10 hover:border-white/15"
            >
              <span className="text-2xl">{food.emoji ?? "🍽️"}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-white">{food.name}</div>
                <div className="text-xs text-white/45">
                  {food.category}
                  {food.brand ? ` · ${food.brand}` : ""}
                  {" · "}
                  {food.nutritionPer100g.calories} kcal / 100{food.unit}
                </div>
              </div>
              <span className="shrink-0 text-xs font-semibold text-cyan-300">
                {food.nutritionPer100g.protein}g protein
              </span>
            </motion.div>
          ))
        ) : (
          <div className="py-8 text-center text-xs text-white/35">
            Type food name to search master database
          </div>
        )}
      </div>
    </div>
  );
}

interface AddMealModalProps {
  onClose: () => void;
  initialMeal?: MealLog | null;
  isDuplicate?: boolean;
}

export function AddMealModal({ onClose, initialMeal = null, isDuplicate = false }: AddMealModalProps) {
  const { createMeal, updateMeal } = useMealMutations();

  // State
  const [mealType, setMealType] = useState<MealType>(
    initialMeal?.mealType ?? "Lunch",
  );
  const [mealName, setMealName] = useState<string>(initialMeal?.mealName ?? "");
  const [date, setDate] = useState<string>(
    isDuplicate ? todayDate() : initialMeal?.date ?? todayDate(),
  );
  const [time, setTime] = useState<string>(
    isDuplicate ? currentTime() : initialMeal?.time ?? currentTime(),
  );
  const [notes, setNotes] = useState<string>(initialMeal?.notes ?? "");
  const [items, setItems] = useState<MealItem[]>(initialMeal?.items ?? []);

  // Food Picker state inside builder
  const [isPickingFood, setIsPickingFood] = useState(false);
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);
  const [selectedFood, setSelectedFood] = useState<Food | null>(null);
  const [quantity, setQuantity] = useState<number | undefined>(undefined);
  const [calculatedWeight, setCalculatedWeight] = useState<number>(100);
  const [pricePaid, setPricePaid] = useState<number>(0);

  // Draft prompt state
  const [draftPrompt, setDraftPrompt] = useState<MealDraft | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  // Check for auto-saved draft on mount (only when creating a new meal)
  useEffect(() => {
    if (!initialMeal) {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        try {
          const parsed = JSON.parse(saved) as MealDraft;
          if (parsed.items && parsed.items.length > 0) {
            setDraftPrompt(parsed);
          }
        } catch (e) {
          localStorage.removeItem(DRAFT_KEY);
        }
      }
    }
  }, [initialMeal]);

  // Continuous auto-save draft to localStorage
  useEffect(() => {
    if (!initialMeal && items.length > 0) {
      const draft: MealDraft = { mealType, mealName, date, time, notes, items };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } else if (!initialMeal && items.length === 0) {
      localStorage.removeItem(DRAFT_KEY);
    }
  }, [items, mealType, mealName, date, time, notes, initialMeal]);

  function restoreDraft() {
    if (draftPrompt) {
      setMealType(draftPrompt.mealType);
      setMealName(draftPrompt.mealName ?? "");
      setDate(draftPrompt.date);
      setTime(draftPrompt.time);
      setNotes(draftPrompt.notes ?? "");
      setItems(draftPrompt.items);
      setDraftPrompt(null);
    }
  }

  function discardDraft() {
    localStorage.removeItem(DRAFT_KEY);
    setDraftPrompt(null);
  }

  // Live aggregated meal totals
  const totals = useMemo(() => {
    return items.reduce(
      (acc, item) => ({
        calories: acc.calories + (item.nutrition?.calories || 0),
        protein:  acc.protein  + (item.nutrition?.protein  || 0),
        carbs:    acc.carbs    + (item.nutrition?.carbs    || 0),
        fat:      acc.fat      + (item.nutrition?.fat      || 0),
        fiber:    acc.fiber    + (item.nutrition?.fiber    || 0),
        cost:     acc.cost     + (item.pricePaid           || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, cost: 0 },
    );
  }, [items]);

  // ── Food Picker Handlers ──
  function handleSelectFoodForPicker(food: Food) {
    setSelectedFood(food);
    setQuantity(undefined);
    const defaultW = food.defaultServing || 100;
    setCalculatedWeight(defaultW);

    // Auto calculate suggested price if food has serving cost or default price
    const estimatedCost = calculateFoodCost(food as any, defaultW);
    setPricePaid(estimatedCost || 20);
  }

  function handleMeasurementChange(newQty: number, calculatedGrams: number) {
    setQuantity(newQty);
    setCalculatedWeight(calculatedGrams);
    if (selectedFood) {
      const cost = calculateFoodCost(selectedFood as any, calculatedGrams);
      if (cost > 0) setPricePaid(cost);
    }
  }

  function handleAddOrUpdateItemInMeal() {
    if (!selectedFood) return;

    const nutrition = previewNutrition(selectedFood.nutritionPer100g, calculatedWeight);

    const newItem: MealItem = {
      foodId: selectedFood.id,
      foodName: selectedFood.name,
      emoji: selectedFood.emoji || "🍽️",
      category: selectedFood.category,
      quantity: quantity || 1,
      unit: selectedFood.unit || "g",
      measurement: selectedFood.measurement,
      calculatedWeight,
      pricePaid: Math.max(0, pricePaid),
      nutrition,
    };

    if (editingItemIndex !== null) {
      // Edit existing item
      const updated = [...items];
      updated[editingItemIndex] = newItem;
      setItems(updated);
      setEditingItemIndex(null);
    } else {
      // Add new item
      setItems([...items, newItem]);
    }

    // Reset picker
    setSelectedFood(null);
    setIsPickingFood(false);
  }

  function handleEditExistingItem(index: number) {
    const item = items[index];
    setEditingItemIndex(index);
    setSelectedFood({
      id: item.foodId,
      name: item.foodName,
      emoji: item.emoji,
      category: item.category as any,
      unit: item.unit || "g",
      defaultServing: 100,
      measurement: item.measurement as any,
      nutritionPer100g: item.nutrition,
    } as Food);
    setQuantity(item.quantity);
    setCalculatedWeight(item.calculatedWeight);
    setPricePaid(item.pricePaid);
    setIsPickingFood(true);
  }

  function handleRemoveItem(index: number) {
    setItems(items.filter((_, i) => i !== index));
  }

  // ── Save Meal Handler ──
  async function handleSaveMeal(startAnother = false) {
    if (items.length === 0) {
      setServerError("Please add at least 1 food item to build your meal.");
      return;
    }

    setServerError(null);

    try {
      const payload = {
        mealType,
        mealName: mealName.trim() || undefined,
        date,
        time,
        notes: notes.trim() || undefined,
        items,
      };

      if (initialMeal && !isDuplicate) {
        await updateMeal.mutateAsync({ id: initialMeal.id, ...payload });
      } else {
        await createMeal.mutateAsync(payload);
      }

      localStorage.removeItem(DRAFT_KEY);

      if (startAnother) {
        // Reset builder for next meal
        setItems([]);
        setNotes("");
        setMealName("");
      } else {
        onClose();
      }
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Failed to save meal");
    }
  }

  // ── Food Picker View Component ──
  if (isPickingFood) {
    return (
      <div className="flex flex-col h-[85vh] bg-[#12121c] text-white">
        <div className="flex items-center justify-between border-b border-white/10 p-4 bg-[#12121c]/95">
          <button
            type="button"
            onClick={() => {
              setIsPickingFood(false);
              setSelectedFood(null);
              setEditingItemIndex(null);
            }}
            className="flex items-center gap-1.5 text-xs font-semibold text-violet-300 hover:text-violet-200 transition-colors"
          >
            <ArrowLeft size={15} /> Back to Meal Builder
          </button>
          <span className="text-sm font-bold text-white">
            {editingItemIndex !== null ? "Edit Food Item" : "Add Food to Meal"}
          </span>
          <button type="button" onClick={onClose} className="text-white/40 hover:text-white">
            <X size={18} />
          </button>
        </div>

        {!selectedFood ? (
          <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
            <FoodSearchStep onSelect={handleSelectFoodForPicker} />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-5 space-y-6 custom-scrollbar">
            {/* Selected Food Header */}
            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-4">
              <div className="flex items-center gap-3">
                <span className="text-3xl">{selectedFood.emoji ?? "🍽️"}</span>
                <div>
                  <h3 className="font-bold text-white text-base">{selectedFood.name}</h3>
                  <p className="text-xs text-white/50">{selectedFood.category}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedFood(null)}
                className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold"
              >
                Change
              </button>
            </div>

            {/* Measurement Input */}
            <MeasurementInput
              food={selectedFood}
              value={quantity}
              onChange={handleMeasurementChange}
            />

            {/* Price Paid */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-white/80">Price Paid for this item (₹)</label>
              <Input
                type="number"
                step="0.5"
                value={pricePaid}
                onChange={(e) => setPricePaid(Number(e.target.value))}
                placeholder="e.g. 20"
              />
            </div>

            {/* Live Nutrition preview for this item */}
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 space-y-2">
              <div className="text-xs uppercase tracking-wider text-white/45 font-semibold">
                Item Nutrition ({calculatedWeight}g)
              </div>
              <div className="grid grid-cols-5 gap-2 text-center text-xs font-semibold">
                <div className="p-2 rounded-xl bg-violet-500/10 text-violet-300 border border-violet-500/20">
                  {previewNutrition(selectedFood.nutritionPer100g, calculatedWeight).calories} kcal
                </div>
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                  {previewNutrition(selectedFood.nutritionPer100g, calculatedWeight).protein}g Pro
                </div>
                <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                  {previewNutrition(selectedFood.nutritionPer100g, calculatedWeight).carbs}g Carb
                </div>
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-300 border border-amber-500/20">
                  {previewNutrition(selectedFood.nutritionPer100g, calculatedWeight).fat}g Fat
                </div>
                <div className="p-2 rounded-xl bg-white/5 text-white/70 border border-white/10">
                  {previewNutrition(selectedFood.nutritionPer100g, calculatedWeight).fiber}g Fib
                </div>
              </div>
            </div>

            <Button
              className="w-full h-12 text-base font-bold shadow-glow"
              onClick={handleAddOrUpdateItemInMeal}
              leadingIcon={<Check size={18} />}
            >
              {editingItemIndex !== null ? "Update Item in Meal" : "Add To Current Meal"}
            </Button>
          </div>
        )}
      </div>
    );
  }

  // ── Main Meal Builder Overview View ──
  return (
    <div className="relative flex flex-col max-h-[90vh] sm:max-h-[85vh] bg-[#12121c] text-white">

      {/* Draft Notification Banner */}
      <AnimatePresence>
        {draftPrompt && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center justify-between gap-3 bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-3 text-xs text-white"
          >
            <div className="flex items-center gap-2">
              <RefreshCw size={14} className="animate-spin" />
              <span>You have an unfinished <strong>{draftPrompt.mealType}</strong> draft ({draftPrompt.items.length} foods).</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={restoreDraft}
                className="rounded-full bg-white px-3 py-1 text-xs font-bold text-violet-900 transition hover:bg-white/90"
              >
                Restore
              </button>
              <button
                type="button"
                onClick={discardDraft}
                className="text-white/70 hover:text-white underline"
              >
                Discard
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Fixed Header ── */}
      <div className="sticky top-0 z-20 flex items-center justify-between border-b border-white/10 bg-[#12121c]/95 p-4 backdrop-blur-xl rounded-t-3xl">
        <div>
          <h2 className="font-display text-xl font-bold text-white">
            {initialMeal && !isDuplicate ? "Edit Meal" : isDuplicate ? "Duplicate Meal" : "Build Meal"}
          </h2>
          <p className="text-xs text-white/50">Add multiple foods and save as one complete meal</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full p-2 text-white/40 hover:bg-white/10 hover:text-white transition-colors"
        >
          <X size={18} />
        </button>
      </div>

      {/* ── Scrollable Body ── */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 custom-scrollbar max-h-[calc(90vh-170px)] sm:max-h-[500px]">

        {/* Meal Type & Details */}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1 sm:col-span-1">
            <label className="text-xs font-medium text-white/80">Meal Type *</label>
            <div className="relative">
              <select
                value={mealType}
                onChange={(e) => setMealType(e.target.value as MealType)}
                className="nw-input h-11 w-full appearance-none rounded-full px-4 pr-8 text-xs bg-[#161626] text-white font-semibold"
              >
                {MEAL_TYPES.map((t) => (
                  <option key={t} value={t} className="bg-[#161626] text-white py-2">
                    {t}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            </div>
          </div>

          <div className="space-y-1 sm:col-span-1">
            <label className="text-xs font-medium text-white/80">Date</label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-11 text-xs" />
          </div>

          <div className="space-y-1 sm:col-span-1">
            <label className="text-xs font-medium text-white/80">Time</label>
            <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="h-11 text-xs" />
          </div>
        </div>

        {/* Added Foods Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-[0.25em] font-semibold text-white/50">
              Meal Foods ({items.length})
            </span>
            <Button
              size="sm"
              onClick={() => {
                setSelectedFood(null);
                setIsPickingFood(true);
              }}
              leadingIcon={<Plus size={14} />}
              className="bg-gradient-to-r from-violet-600 to-cyan-500 hover:opacity-90 shadow-glow"
            >
              Add Food
            </Button>
          </div>

          {items.length === 0 ? (
            <div
              role="button"
              tabIndex={0}
              onClick={() => setIsPickingFood(true)}
              onKeyDown={(e) => { if (e.key === "Enter") setIsPickingFood(true); }}
              className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-white/5 py-10 px-4 text-center cursor-pointer hover:bg-white/10 transition-colors"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-violet-500/20 text-violet-300 mb-3">
                <Plus size={24} />
              </div>
              <p className="text-sm font-semibold text-white">No foods in this meal yet</p>
              <p className="text-xs text-white/50 mt-1 max-w-xs">
                Click to search foods (Rice, Chicken, Eggs, Dal) and build your full meal.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {items.map((item, idx) => (
                <motion.div
                  key={`${item.foodId}-${idx}`}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-md"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-2xl shrink-0">{item.emoji || "🍽️"}</span>
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-sm text-white">{item.foodName}</div>
                      <div className="text-xs text-white/50 flex items-center gap-2">
                        <span>{item.calculatedWeight}g</span>
                        <span>·</span>
                        <span className="text-violet-300 font-semibold">{item.nutrition.calories} kcal</span>
                        <span>·</span>
                        <span className="text-emerald-300">{item.nutrition.protein}g protein</span>
                        <span>·</span>
                        <span className="text-amber-300">₹{item.pricePaid}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEditExistingItem(idx)}
                      className="rounded-full p-2 text-white/50 hover:bg-white/10 hover:text-white transition-colors"
                      title="Edit Item"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      className="rounded-full p-2 text-rose-400/70 hover:bg-rose-500/20 hover:text-rose-300 transition-colors"
                      title="Remove Item"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Optional Notes */}
        <div className="space-y-1">
          <label className="text-xs font-medium text-white/70">Notes (optional)</label>
          <Input
            placeholder="e.g. post-workout meal, homemade"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        {serverError && (
          <div role="alert" className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            {serverError}
          </div>
        )}
      </div>

      {/* ── Sticky Bottom Action & Live Summary Bar ── */}
      <div className="sticky bottom-0 z-20 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-white/15 bg-[#12121c]/95 p-4 backdrop-blur-2xl rounded-b-3xl shadow-2xl pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
        {/* Left Side Live Totals */}
        <div className="flex items-center justify-around sm:justify-start gap-4 py-1 sm:py-0 border-b sm:border-b-0 border-white/10 pb-2 sm:pb-0">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-semibold text-white/40">Calories</span>
            <span className="font-display text-base font-bold text-violet-300">{Math.round(totals.calories)} kcal</span>
          </div>
          <div className="h-6 w-[1px] bg-white/10" />
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-semibold text-white/40">Protein</span>
            <span className="font-display text-base font-bold text-emerald-300">{totals.protein.toFixed(1)}g</span>
          </div>
          <div className="h-6 w-[1px] bg-white/10" />
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-semibold text-white/40">Cost</span>
            <span className="font-display text-base font-bold text-amber-300">₹{Math.round(totals.cost)}</span>
          </div>
        </div>

        {/* Right Side Buttons */}
        <div className="flex items-center gap-2 justify-end">
          <motion.button
            whileTap={{ scale: 0.95 }}
            type="button"
            disabled={createMeal.isPending || updateMeal.isPending || items.length === 0}
            onClick={() => handleSaveMeal(true)}
            className="flex h-11 items-center justify-center rounded-full border border-white/20 bg-white/10 px-4 text-xs font-semibold text-white transition hover:bg-white/20 disabled:opacity-40"
          >
            Save & Another
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            type="button"
            disabled={createMeal.isPending || updateMeal.isPending || items.length === 0}
            onClick={() => handleSaveMeal(false)}
            className="flex h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-600 via-indigo-500 to-cyan-400 px-6 font-display text-sm font-semibold text-white shadow-glow transition hover:opacity-95 disabled:opacity-40"
          >
            {(createMeal.isPending || updateMeal.isPending) ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Check size={16} />
            )}
            <span>{(createMeal.isPending || updateMeal.isPending) ? "Saving…" : `Save ${mealType}`}</span>
          </motion.button>
        </div>
      </div>

    </div>
  );
}
