/**
 * GET /api/foods/search?q=<query>&category=<cat>&limit=<n>
 *
 * Full-text search over the food master database.
 * Returns master foods + the authenticated user's custom foods.
 * Uses MongoDB text index on name + brand fields.
 */

import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db/dbConnect";
import { Food } from "@/models/Food";
import { getSession } from "@/lib/auth/session";
import { serializeFood } from "@/lib/food-utils";
import type { FoodsResponse } from "@/types/food";

export async function GET(req: NextRequest): Promise<NextResponse<FoodsResponse>> {
  try {
    const { searchParams } = req.nextUrl;
    const q        = (searchParams.get("q") ?? "").trim();
    const category = searchParams.get("category") ?? undefined;
    const limit    = Math.min(50, parseInt(searchParams.get("limit") ?? "20", 10));

    // Return empty results for very short queries
    if (q.length < 1) {
      return NextResponse.json({ success: true, foods: [], total: 0 }, { status: 200 });
    }

    await dbConnect();
    const session = await getSession();

    // Scope: master foods + current user's custom foods
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const scopeFilter: Record<string, any> = {
      $or: [
        { isCustom: false },
        ...(session ? [{ isCustom: true, userId: session.userId }] : []),
      ],
    };

    if (category) scopeFilter["category"] = category;

    // Strategy: try text search first; fall back to regex for partial matches
    let foods: Array<Record<string, unknown>> = [];

    try {
      foods = await Food.find({
        $text: { $search: q },
        ...scopeFilter,
      })
        .select({ score: { $meta: "textScore" } })
        .sort({ score: { $meta: "textScore" } })
        .limit(limit)
        .lean() as unknown as Array<Record<string, unknown>>;
    } catch {
      // Text index may not be ready yet — fall back to regex
      foods = [];
    }

    // If text search returned nothing, use case-insensitive regex
    if (foods.length === 0) {
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      foods = await Food.find({
        name: { $regex: regex },
        ...scopeFilter,
      })
        .sort({ isCustom: 1, name: 1 })
        .limit(limit)
        .lean() as unknown as Array<Record<string, unknown>>;
    }

    return NextResponse.json(
      { success: true, foods: foods.map(serializeFood), total: foods.length },
      { status: 200 },
    );
  } catch (err) {
    console.error("[GET /api/foods/search]", err);
    return NextResponse.json(
      { success: false, message: "Search failed" },
      { status: 500 },
    );
  }
}
