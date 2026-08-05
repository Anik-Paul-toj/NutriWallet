/**
 * GET    /api/meals/:id
 * PATCH  /api/meals/:id
 * DELETE /api/meals/:id
 */

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { dbConnect } from "@/lib/db/dbConnect";
import { Meal } from "@/models/Meal";
import { updateMealSchema, formatZodErrors } from "@/lib/validations/meal";
import { serializeMeal } from "@/lib/meal-utils";
import type { MealResponse, MealItem } from "@/types/meal";

type Params = { params: Promise<{ id: string }> };

// ─── GET ──────────────────────────────────────────────────────────────────────

export async function GET(
  _req: NextRequest,
  { params }: Params,
): Promise<NextResponse<MealResponse>> {
  try {
    const { id } = await params;
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
    }

    await dbConnect();
    const meal = await Meal.findOne({ _id: id, userId: session.userId })
      .populate("foodId")
      .lean();

    if (!meal) {
      return NextResponse.json({ success: false, message: "Meal not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, meal: serializeMeal(meal) }, { status: 200 });
  } catch (err) {
    console.error("[GET /api/meals/:id]", err);
    return NextResponse.json({ success: false, message: "Failed to fetch meal" }, { status: 500 });
  }
}

// ─── PATCH ────────────────────────────────────────────────────────────────────

export async function PATCH(
  req: NextRequest,
  { params }: Params,
): Promise<NextResponse<MealResponse>> {
  try {
    const { id } = await params;
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
    }

    let body: unknown;
    try { body = await req.json(); } catch {
      return NextResponse.json({ success: false, message: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = updateMealSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Validation failed", errors: formatZodErrors(parsed.error) },
        { status: 422 },
      );
    }

    await dbConnect();

    const existing = await Meal.findOne({ _id: id, userId: session.userId });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Meal not found" }, { status: 404 });
    }

    const updates: Record<string, unknown> = {};
    if (parsed.data.mealType !== undefined) updates["mealType"] = parsed.data.mealType;
    if (parsed.data.mealName !== undefined) updates["mealName"] = parsed.data.mealName;
    if (parsed.data.date     !== undefined) updates["date"]     = parsed.data.date;
    if (parsed.data.time     !== undefined) updates["time"]     = parsed.data.time;
    if (parsed.data.notes    !== undefined) updates["notes"]    = parsed.data.notes;

    if (parsed.data.items && parsed.data.items.length > 0) {
      const items: MealItem[] = parsed.data.items as MealItem[];
      updates["items"] = items;

      updates["totalCalories"] = Math.round(items.reduce((sum, item) => sum + (item.nutrition.calories || 0), 0) * 10) / 10;
      updates["totalProtein"]  = Math.round(items.reduce((sum, item) => sum + (item.nutrition.protein || 0), 0) * 10) / 10;
      updates["totalCarbs"]    = Math.round(items.reduce((sum, item) => sum + (item.nutrition.carbs || 0), 0) * 10) / 10;
      updates["totalFat"]      = Math.round(items.reduce((sum, item) => sum + (item.nutrition.fat || 0), 0) * 10) / 10;
      updates["totalFiber"]    = Math.round(items.reduce((sum, item) => sum + (item.nutrition.fiber || 0), 0) * 10) / 10;
      updates["totalCost"]     = Math.round(items.reduce((sum, item) => sum + (item.pricePaid || 0), 0) * 100) / 100;
    }

    const updated = await Meal.findByIdAndUpdate(id, { $set: updates }, { new: true })
      .populate("foodId")
      .lean();

    return NextResponse.json(
      { success: true, message: "Meal updated", meal: serializeMeal(updated) },
      { status: 200 },
    );
  } catch (err) {
    console.error("[PATCH /api/meals/:id]", err);
    return NextResponse.json({ success: false, message: "Failed to update meal" }, { status: 500 });
  }
}

// ─── DELETE ───────────────────────────────────────────────────────────────────

export async function DELETE(
  _req: NextRequest,
  { params }: Params,
): Promise<NextResponse> {
  try {
    const { id } = await params;
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
    }

    await dbConnect();

    const meal = await Meal.findOneAndDelete({ _id: id, userId: session.userId });
    if (!meal) {
      return NextResponse.json({ success: false, message: "Meal not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Meal deleted" }, { status: 200 });
  } catch (err) {
    console.error("[DELETE /api/meals/:id]", err);
    return NextResponse.json({ success: false, message: "Failed to delete meal" }, { status: 500 });
  }
}
