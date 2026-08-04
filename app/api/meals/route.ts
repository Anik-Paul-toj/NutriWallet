/**
 * GET  /api/meals  — list meals for the authenticated user
 * POST /api/meals  — log a new meal
 *
 * Query params for GET:
 *   date    — "YYYY-MM-DD"  (defaults to today)
 *   limit   — max results   (default 50)
 *   page    — page number   (default 1)
 */

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { dbConnect } from "@/lib/db/dbConnect";
import { Meal } from "@/models/Meal";
import { Food } from "@/models/Food";
import { User } from "@/models/User";
import { createMealSchema, formatZodErrors } from "@/lib/validations/meal";
import { calculateNutrition, todayDate, currentTime } from "@/lib/nutrition";
import { serializeMeal } from "@/lib/meal-utils";
import type { MealsResponse, MealResponse } from "@/types/meal";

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

    let body: unknown;
    try { body = await req.json(); } catch {
      return NextResponse.json({ success: false, message: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = createMealSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Validation failed", errors: formatZodErrors(parsed.error) },
        { status: 422 },
      );
    }

    await dbConnect();

    // Verify the food exists and fetch its nutrition data
    const food = await Food.findById(parsed.data.foodId).lean();
    if (!food) {
      return NextResponse.json(
        { success: false, message: "Food not found", errors: { foodId: ["Selected food does not exist"] } },
        { status: 404 },
      );
    }

    // Verify the user exists
    const user = await User.findById(session.userId).lean();
    if (!user) {
      return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
    }

    // Calculate nutrition server-side — client never provides these
    const calculated = calculateNutrition(
      food.nutritionPer100g as { calories: number; protein: number; carbs: number; fat: number; fiber: number },
      parsed.data.weight,
    );

    const meal = await Meal.create({
      userId:    session.userId,
      foodId:    parsed.data.foodId,
      weight:    parsed.data.weight,
      pricePaid: parsed.data.pricePaid,
      mealType:  parsed.data.mealType,
      date:      parsed.data.date  ?? todayDate(),
      time:      parsed.data.time  ?? currentTime(),
      notes:     parsed.data.notes,
      calculated,
    });

    // Populate food for the response
    await meal.populate("foodId");

    return NextResponse.json(
      { success: true, message: "Meal logged", meal: serializeMeal(meal.toObject()) },
      { status: 201 },
    );
  } catch (err) {
    console.error("[POST /api/meals]", err);
    return NextResponse.json({ success: false, message: "Failed to log meal" }, { status: 500 });
  }
}
