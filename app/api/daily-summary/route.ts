/**
 * GET /api/daily-summary?date=YYYY-MM-DD
 */

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { dbConnect } from "@/lib/db/dbConnect";
import { Meal } from "@/models/Meal";
import { User } from "@/models/User";
import "@/models/Food"; // register schema so .populate("foodId") works
import { buildDailySummary, todayDate } from "@/lib/nutrition";
import { serializeMeal } from "@/lib/meal-utils";
import type { DailySummaryResponse, MealLog } from "@/types/meal";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest): Promise<NextResponse<DailySummaryResponse>> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
    }

    const { searchParams } = req.nextUrl;
    const date = searchParams.get("date") ?? todayDate();

    await dbConnect();

    const user = await User.findById(session.userId).lean();
    if (!user) {
      return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
    }

    const rawMeals = await Meal.find({ userId: session.userId, date })
      .populate("foodId")
      .sort({ time: 1, createdAt: 1 })
      .lean();

    const meals = rawMeals.map(serializeMeal) as MealLog[];

    const summary = buildDailySummary(
      meals,
      user.dailyGoals as { calories: number; protein: number; carbs: number; fat: number; fiber: number; water: number },
      user.dailyBudget,
      date,
    );

    return NextResponse.json({ success: true, summary, meals }, { status: 200 });
  } catch (err) {
    console.error("[GET /api/daily-summary]", err);
    return NextResponse.json({ success: false, message: "Failed to fetch daily summary" }, { status: 500 });
  }
}
