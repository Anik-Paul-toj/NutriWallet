/**
 * lib/meal-utils.ts
 *
 * Serializes a Mongoose lean Meal document (with populated foodId)
 * into the public MealLog type.
 */

import type { MealLog } from "@/types/meal";
import { serializeFood } from "@/lib/food-utils";

export function serializeMeal(doc: unknown): MealLog {
  const d = doc as Record<string, unknown>;

  // foodId is either a populated object or a raw ObjectId string
  const foodRaw = d["foodId"];
  const food =
    foodRaw && typeof foodRaw === "object" && "_id" in (foodRaw as object)
      ? serializeFood(foodRaw)
      : null;

  const calculated = d["calculated"] as {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
  };

  return {
    id: (d["_id"] as { toString(): string }).toString(),
    userId: (d["userId"] as { toString(): string }).toString(),
    food: food!,
    foodId: food?.id ?? (foodRaw as { toString(): string }).toString(),
    weight: d["weight"] as number,
    pricePaid: d["pricePaid"] as number,
    mealType: d["mealType"] as MealLog["mealType"],
    date: d["date"] as string,
    time: d["time"] as string,
    calculated,
    notes: d["notes"] as string | undefined,
    createdAt: (d["createdAt"] as Date).toISOString(),
    updatedAt: (d["updatedAt"] as Date).toISOString(),
  };
}
