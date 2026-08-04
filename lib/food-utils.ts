/**
 * lib/food-utils.ts
 *
 * Shared helper to serialize a Mongoose lean Food document
 * into the public Food type. Imported by all food API routes.
 */

import type { Food as FoodType } from "@/types/food";

export function serializeFood(doc: unknown): FoodType {
  const d = doc as Record<string, unknown>;
  return {
    id: (d["_id"] as { toString(): string }).toString(),
    name: d["name"] as string,
    category: d["category"] as FoodType["category"],
    unit: d["unit"] as FoodType["unit"],
    displayUnit: d["displayUnit"] as string | undefined,
    brand: d["brand"] as string | undefined,
    emoji: d["emoji"] as string | undefined,
    nutritionPer100g: d["nutritionPer100g"] as FoodType["nutritionPer100g"],
    defaultServing: d["defaultServing"] as number,
    servingOptions: d["servingOptions"] as FoodType["servingOptions"],
    measurement: d["measurement"] as FoodType["measurement"],
    image: d["image"] as string | undefined,
    categoryColor: d["categoryColor"] as string | undefined,
    trackCost: (d["trackCost"] as boolean | undefined) ?? true,
    favorite: (d["favorite"] as boolean | undefined) ?? false,
    isCustom: d["isCustom"] as boolean,
    userId: d["userId"]
      ? (d["userId"] as { toString(): string }).toString()
      : undefined,
    createdAt: (d["createdAt"] as Date).toISOString(),
    updatedAt: (d["updatedAt"] as Date).toISOString(),
  };
}
