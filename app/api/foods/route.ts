/**
 * GET  /api/foods  — list all foods (paginated, optional category filter)
 * POST /api/foods  — create a custom food (auth required)
 */

import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db/dbConnect";
import { Food } from "@/models/Food";
import { getSession } from "@/lib/auth/session";
import { createFoodSchema, formatZodErrors } from "@/lib/validations/food";
import { serializeFood } from "@/lib/food-utils";
import type { FoodsResponse, FoodResponse } from "@/types/food";

// ─── GET /api/foods ───────────────────────────────────────────────────────────

export async function GET(req: NextRequest): Promise<NextResponse<FoodsResponse>> {
  try {
    await dbConnect();

    const { searchParams } = req.nextUrl;
    const category  = searchParams.get("category") ?? undefined;
    const page      = Math.max(1, parseInt(searchParams.get("page")  ?? "1",  10));
    const limit     = Math.min(100, parseInt(searchParams.get("limit") ?? "50", 10));
    const skip      = (page - 1) * limit;

    // Build filter — always include master foods; include user's custom foods if authed
    const session = await getSession();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = {
      $or: [
        { isCustom: false },
        ...(session ? [{ isCustom: true, userId: session.userId }] : []),
      ],
    };

    if (category) filter["category"] = category;

    const [foods, total] = await Promise.all([
      Food.find(filter).sort({ isCustom: 1, name: 1 }).skip(skip).limit(limit).lean(),
      Food.countDocuments(filter),
    ]);

    const serialized = (foods as unknown[]).map(serializeFood);

    return NextResponse.json({ success: true, foods: serialized, total }, { status: 200 });
  } catch (err) {
    console.error("[GET /api/foods]", err);
    return NextResponse.json(
      { success: false, message: "Failed to fetch foods" },
      { status: 500 },
    );
  }
}

// ─── POST /api/foods ──────────────────────────────────────────────────────────

export async function POST(req: NextRequest): Promise<NextResponse<FoodResponse>> {
  try {
    // Auth required to create custom foods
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

    const parsed = createFoodSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Validation failed", errors: formatZodErrors(parsed.error) },
        { status: 422 },
      );
    }

    await dbConnect();

    const food = await Food.create({
      ...parsed.data,
      isCustom: true,
      userId: session.userId,
    });

    return NextResponse.json(
      { success: true, message: "Food created", food: serializeFood(food.toObject() as unknown) },
      { status: 201 },
    );
  } catch (err) {
    console.error("[POST /api/foods]", err);
    return NextResponse.json(
      { success: false, message: "Failed to create food" },
      { status: 500 },
    );
  }
}


