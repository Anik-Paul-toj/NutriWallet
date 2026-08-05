/**
 * lib/meal-utils.ts
 *
 * Serializes Mongoose Meal documents into public MealLog type
 * with 100% backward compatibility for legacy single-food entries.
 */

import type { MealLog, MealItem } from "@/types/meal";
import type { Food, FoodCategory, FoodUnit } from "@/types/food";
import { serializeFood } from "@/lib/food-utils";

export function serializeMeal(doc: unknown): MealLog {
  const d = doc as Record<string, unknown>;

  const id = (d["_id"] as { toString(): string }).toString();
  const userId = (d["userId"] as { toString(): string }).toString();
  const mealType = (d["mealType"] as MealLog["mealType"]) || "Lunch";
  const date = (d["date"] as string) || new Date().toISOString().split("T")[0];
  const time = (d["time"] as string) || "12:00";
  const notes = d["notes"] as string | undefined;

  let items: MealItem[] = [];

  // Check if document has new multi-item items array
  if (Array.isArray(d["items"]) && d["items"].length > 0) {
    items = (d["items"] as Record<string, unknown>[]).map((item) => ({
      foodId: (item["foodId"] as { toString(): string })?.toString() ?? "",
      foodName: (item["foodName"] as string) || "Food Item",
      emoji: item["emoji"] as string | undefined,
      category: item["category"] as string | undefined,
      quantity: (item["quantity"] as number) || 1,
      unit: item["unit"] as string | undefined,
      measurement: item["measurement"] as MealItem["measurement"],
      calculatedWeight: (item["calculatedWeight"] as number) || 100,
      pricePaid: (item["pricePaid"] as number) || 0,
      nutrition: (item["nutrition"] as MealItem["nutrition"]) || {
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0,
        fiber: 0,
      },
    }));
  } else if (d["foodId"]) {
    // ── Safe Legacy Migration Strategy ──
    const foodRaw = d["foodId"];
    const foodObj =
      foodRaw && typeof foodRaw === "object" && "_id" in (foodRaw as object)
        ? serializeFood(foodRaw)
        : null;

    const legacyWeight = (d["weight"] as number) || 100;
    const legacyCost = (d["pricePaid"] as number) || 0;
    const legacyNutrition = (d["calculated"] as MealItem["nutrition"]) || {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      fiber: 0,
    };

    const singleItem: MealItem = {
      foodId: foodObj?.id ?? (typeof foodRaw === "string" ? foodRaw : (foodRaw as { toString(): string })?.toString() ?? ""),
      foodName: foodObj?.name || "Logged Food",
      emoji: foodObj?.emoji || "🍽️",
      category: foodObj?.category,
      quantity: 1,
      unit: foodObj?.unit || "g",
      measurement: foodObj?.measurement,
      calculatedWeight: legacyWeight,
      pricePaid: legacyCost,
      nutrition: legacyNutrition,
    };

    items = [singleItem];
  }

  // Calculate overall totals
  const totalCalories =
    (d["totalCalories"] as number) ??
    items.reduce((acc, i) => acc + (i.nutrition?.calories || 0), 0);

  const totalProtein =
    (d["totalProtein"] as number) ??
    items.reduce((acc, i) => acc + (i.nutrition?.protein || 0), 0);

  const totalCarbs =
    (d["totalCarbs"] as number) ??
    items.reduce((acc, i) => acc + (i.nutrition?.carbs || 0), 0);

  const totalFat =
    (d["totalFat"] as number) ??
    items.reduce((acc, i) => acc + (i.nutrition?.fat || 0), 0);

  const totalFiber =
    (d["totalFiber"] as number) ??
    items.reduce((acc, i) => acc + (i.nutrition?.fiber || 0), 0);

  const totalCost =
    (d["totalCost"] as number) ??
    items.reduce((acc, i) => acc + (i.pricePaid || 0), 0);

  const totalWeight = items.reduce((acc, i) => acc + (i.calculatedWeight || 0), 0);

  // Populated legacy food reference for backward compatibility in existing components
  const firstFoodRaw = d["foodId"];
  const legacyFood: Partial<Food> =
    firstFoodRaw && typeof firstFoodRaw === "object" && "_id" in (firstFoodRaw as object)
      ? serializeFood(firstFoodRaw)
      : {
          id: items[0]?.foodId || "",
          name: items[0]?.foodName || "Logged Meal",
          emoji: items[0]?.emoji || "🍽️",
          category: (items[0]?.category as FoodCategory) || "Protein",
          unit: (items[0]?.unit as FoodUnit) || "g",
          defaultServing: 100,
          nutritionPer100g: items[0]?.nutrition || { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
        };

  return {
    id,
    userId,
    mealType,
    mealName: (d["mealName"] as string) || undefined,
    date,
    time,
    notes,
    items,
    totalCalories: Math.round(totalCalories * 10) / 10,
    totalProtein: Math.round(totalProtein * 10) / 10,
    totalCarbs: Math.round(totalCarbs * 10) / 10,
    totalFat: Math.round(totalFat * 10) / 10,
    totalFiber: Math.round(totalFiber * 10) / 10,
    totalCost: Math.round(totalCost * 100) / 100,

    // Backward compatibility properties
    food: legacyFood,
    foodId: legacyFood.id ?? "",
    weight: totalWeight,
    pricePaid: Math.round(totalCost * 100) / 100,
    calculated: {
      calories: Math.round(totalCalories * 10) / 10,
      protein: Math.round(totalProtein * 10) / 10,
      carbs: Math.round(totalCarbs * 10) / 10,
      fat: Math.round(totalFat * 10) / 10,
      fiber: Math.round(totalFiber * 10) / 10,
    },

    createdAt: d["createdAt"] ? new Date(d["createdAt"] as string | Date).toISOString() : new Date().toISOString(),
    updatedAt: d["updatedAt"] ? new Date(d["updatedAt"] as string | Date).toISOString() : new Date().toISOString(),
  };
}
