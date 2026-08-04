/**
 * GET    /api/foods/:id  — fetch a single food
 * PATCH  /api/foods/:id  — update a food (owner or admin only)
 * DELETE /api/foods/:id  — delete a food (owner only, custom foods only)
 */

import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db/dbConnect";
import { Food } from "@/models/Food";
import { getSession } from "@/lib/auth/session";
import { updateFoodSchema, formatZodErrors } from "@/lib/validations/food";
import { serializeFood } from "@/lib/food-utils";
import type { FoodResponse } from "@/types/food";

type Params = { params: Promise<{ id: string }> };

// ─── GET /api/foods/:id ───────────────────────────────────────────────────────

export async function GET(
  _req: NextRequest,
  { params }: Params,
): Promise<NextResponse<FoodResponse>> {
  try {
    const { id } = await params;
    await dbConnect();

    const food = await Food.findById(id).lean();
    if (!food) {
      return NextResponse.json(
        { success: false, message: "Food not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { success: true, food: serializeFood(food as unknown) },
      { status: 200 },
    );
  } catch (err) {
    console.error("[GET /api/foods/:id]", err);
    return NextResponse.json(
      { success: false, message: "Failed to fetch food" },
      { status: 500 },
    );
  }
}

// ─── PATCH /api/foods/:id ─────────────────────────────────────────────────────

export async function PATCH(
  req: NextRequest,
  { params }: Params,
): Promise<NextResponse<FoodResponse>> {
  try {
    const { id } = await params;

    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { success: false, message: "Not authenticated" },
        { status: 401 },
      );
    }

    let body: unknown;
    try { body = await req.json(); } catch {
      return NextResponse.json({ success: false, message: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = updateFoodSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Validation failed", errors: formatZodErrors(parsed.error) },
        { status: 422 },
      );
    }

    await dbConnect();

    const existing = await Food.findById(id);
    if (!existing) {
      return NextResponse.json(
        { success: false, message: "Food not found" },
        { status: 404 },
      );
    }

    // Only the owner can edit their custom foods
    if (
      existing.isCustom &&
      existing.userId?.toString() !== session.userId
    ) {
      return NextResponse.json(
        { success: false, message: "You do not have permission to edit this food" },
        { status: 403 },
      );
    }

    // Build flat update object to handle nested nutritionPer100g safely
    const updates: Record<string, unknown> = {};
    if (parsed.data.name)                 updates["name"]           = parsed.data.name;
    if (parsed.data.category)             updates["category"]       = parsed.data.category;
    if (parsed.data.unit)                 updates["unit"]           = parsed.data.unit;
    if (parsed.data.displayUnit !== undefined) updates["displayUnit"] = parsed.data.displayUnit;
    if (parsed.data.brand !== undefined)  updates["brand"]          = parsed.data.brand;
    if (parsed.data.emoji !== undefined)  updates["emoji"]          = parsed.data.emoji;
    if (parsed.data.defaultServing)       updates["defaultServing"] = parsed.data.defaultServing;
    if (parsed.data.servingOptions)       updates["servingOptions"] = parsed.data.servingOptions;
    if (parsed.data.image)                updates["image"]          = parsed.data.image;
    if (parsed.data.categoryColor !== undefined) updates["categoryColor"] = parsed.data.categoryColor;
    if (parsed.data.trackCost !== undefined)     updates["trackCost"]     = parsed.data.trackCost;
    if (parsed.data.favorite !== undefined)      updates["favorite"]      = parsed.data.favorite;

    if (parsed.data.nutritionPer100g) {
      const n = parsed.data.nutritionPer100g;
      if (n.calories !== undefined) updates["nutritionPer100g.calories"] = n.calories;
      if (n.protein  !== undefined) updates["nutritionPer100g.protein"]  = n.protein;
      if (n.carbs    !== undefined) updates["nutritionPer100g.carbs"]    = n.carbs;
      if (n.fat      !== undefined) updates["nutritionPer100g.fat"]      = n.fat;
      if (n.fiber    !== undefined) updates["nutritionPer100g.fiber"]    = n.fiber;
    }

    const updated = await Food.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true },
    ).lean();

    return NextResponse.json(
      {
        success: true,
        message: "Food updated",
        food: serializeFood(updated as unknown),
      },
      { status: 200 },
    );
  } catch (err) {
    console.error("[PATCH /api/foods/:id]", err);
    return NextResponse.json(
      { success: false, message: "Failed to update food" },
      { status: 500 },
    );
  }
}

// ─── DELETE /api/foods/:id ────────────────────────────────────────────────────

export async function DELETE(
  _req: NextRequest,
  { params }: Params,
): Promise<NextResponse> {
  try {
    const { id } = await params;

    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { success: false, message: "Not authenticated" },
        { status: 401 },
      );
    }

    await dbConnect();

    const food = await Food.findById(id);
    if (!food) {
      return NextResponse.json(
        { success: false, message: "Food not found" },
        { status: 404 },
      );
    }

    // Only custom foods can be deleted; master database foods are protected
    if (!food.isCustom) {
      return NextResponse.json(
        { success: false, message: "Master database foods cannot be deleted" },
        { status: 403 },
      );
    }

    // Only the owner can delete their custom food
    if (food.userId?.toString() !== session.userId) {
      return NextResponse.json(
        { success: false, message: "You do not have permission to delete this food" },
        { status: 403 },
      );
    }

    await Food.findByIdAndDelete(id);

    return NextResponse.json(
      { success: true, message: "Food deleted successfully" },
      { status: 200 },
    );
  } catch (err) {
    console.error("[DELETE /api/foods/:id]", err);
    return NextResponse.json(
      { success: false, message: "Failed to delete food" },
      { status: 500 },
    );
  }
}
