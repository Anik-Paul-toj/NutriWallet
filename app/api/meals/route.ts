/**
 * GET  /api/meals  — list meals for the authenticated user
 * POST /api/meals  — log a multi-item meal
 */

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { dbConnect } from "@/lib/db/dbConnect";
import { Meal } from "@/models/Meal";
import { Food } from "@/models/Food";
import { createMealSchema, formatZodErrors } from "@/lib/validations/meal";
import { calculateNutrition, todayDate, currentTime } from "@/lib/nutrition";
import { serializeMeal } from "@/lib/meal-utils";
import type { MealsResponse, MealResponse, MealItem, MealType } from "@/types/meal";

// ─── GET ──────────────────────────────────────────────────────────────────────

export async function GET(req: NextRequest): Promise<NextResponse<MealsResponse>> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
    }

    await dbConnect();

    const { searchParams } = req.nextUrl;
    const date  = searchParams.get("date")  ?? todayDate();
    const page  = Math.max(1, parseInt(searchParams.get("page")  ?? "1",  10));
    const limit = Math.min(100, parseInt(searchParams.get("limit") ?? "50", 10));
    const skip  = (page - 1) * limit;

    const filter: Record<string, unknown> = { userId: session.userId };
    if (date !== "all") filter["date"] = date;

    const [meals, total] = await Promise.all([
      Meal.find(filter)
        .populate("foodId")
        .sort({ time: 1, createdAt: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Meal.countDocuments(filter),
    ]);

    return NextResponse.json(
      { success: true, meals: meals.map(serializeMeal), total },
      { status: 200 },
    );
  } catch (err) {
    console.error("[GET /api/meals]", err);
    return NextResponse.json({ success: false, message: "Failed to fetch meals" }, { status: 500 });
  }
}

// ─── POST ─────────────────────────────────────────────────────────────────────

export async function POST(req: NextRequest): Promise<NextResponse<MealResponse>> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
    }

    let body: any;
    try { body = await req.json(); } catch {
      return NextResponse.json({ success: false, message: "Invalid JSON body" }, { status: 400 });
    }

    await dbConnect();

    // Legacy payload fallback conversion: if body has foodId & weight instead of items
    if (body.foodId && !body.items) {
      const food = await Food.findById(body.foodId).lean();
      if (!food) {
        return NextResponse.json({ success: false, message: "Food not found" }, { status: 404 });
      }
      const nutrition = calculateNutrition(
        food.nutritionPer100g as any,
        body.weight,
      );
      body.items = [{
        foodId: food._id.toString(),
        foodName: food.name,
        emoji: food.emoji || "🍽️",
        category: food.category,
        quantity: 1,
        unit: food.unit || "g",
        measurement: food.measurement,
        calculatedWeight: body.weight,
        pricePaid: body.pricePaid || 0,
        nutrition,
      }];
    }

    const parsed = createMealSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Validation failed", errors: formatZodErrors(parsed.error) },
        { status: 422 },
      );
    }

    // Calculate aggregated totals across all items
    const items: MealItem[] = parsed.data.items as MealItem[];
    const totalCalories = items.reduce((sum, item) => sum + (item.nutrition.calories || 0), 0);
    const totalProtein  = items.reduce((sum, item) => sum + (item.nutrition.protein || 0), 0);
    const totalCarbs    = items.reduce((sum, item) => sum + (item.nutrition.carbs || 0), 0);
    const totalFat      = items.reduce((sum, item) => sum + (item.nutrition.fat || 0), 0);
    const totalFiber    = items.reduce((sum, item) => sum + (item.nutrition.fiber || 0), 0);
    const totalCost     = items.reduce((sum, item) => sum + (item.pricePaid || 0), 0);

    const mealDoc: any = await Meal.create({
      userId:        session.userId,
      mealType:      parsed.data.mealType as MealType,
      mealName:      parsed.data.mealName,
      date:          parsed.data.date ?? todayDate(),
      time:          parsed.data.time ?? currentTime(),
      notes:         parsed.data.notes,
      items:         parsed.data.items,
      totalCalories: Math.round(totalCalories * 10) / 10,
      totalProtein:  Math.round(totalProtein * 10) / 10,
      totalCarbs:    Math.round(totalCarbs * 10) / 10,
      totalFat:      Math.round(totalFat * 10) / 10,
      totalFiber:    Math.round(totalFiber * 10) / 10,
      totalCost:     Math.round(totalCost * 100) / 100,
    });

    const serialized = serializeMeal(mealDoc.toObject());

    return NextResponse.json(
      { success: true, message: "Meal logged", meal: serialized },
      { status: 201 },
    );
  } catch (err) {
    console.error("[POST /api/meals]", err);
    return NextResponse.json({ success: false, message: "Failed to log meal" }, { status: 500 });
  }
}
