/**
 * GET  /api/profile  — returns the authenticated user's full profile
 * PATCH /api/profile — updates editable profile fields
 */

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { dbConnect } from "@/lib/db/dbConnect";
import { User } from "@/models/User";
import { profileUpdateSchema, formatZodErrors } from "@/lib/validations/auth";
import type { PublicUser } from "@/types/auth";

function daysInCurrentMonth(): number {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
}

function toPublicUser(user: ReturnType<(typeof User)["hydrate"]> | Record<string, unknown>): PublicUser {
  const u = user as Record<string, unknown>;
  return {
    id: (u["_id"] as { toString(): string }).toString(),
    name: u["name"] as string,
    email: u["email"] as string,
    avatar: u["avatar"] as string | undefined,
    monthlyBudget: u["monthlyBudget"] as number,
    dailyBudget: u["dailyBudget"] as number,
    dailyGoals: u["dailyGoals"] as PublicUser["dailyGoals"],
    bodyInfo: (u["bodyInfo"] ?? {}) as PublicUser["bodyInfo"],
    isOnboardingCompleted: u["isOnboardingCompleted"] as boolean,
    createdAt: (u["createdAt"] as Date).toISOString(),
    updatedAt: (u["updatedAt"] as Date).toISOString(),
  };
}

// ─── GET ──────────────────────────────────────────────────────────────────────

export async function GET(): Promise<NextResponse> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
    }

    await dbConnect();
    const user = await User.findById(session.userId).lean();
    if (!user) {
      return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, user: toPublicUser(user as unknown as Record<string, unknown>) });
  } catch (err) {
    console.error("[GET /api/profile]", err);
    return NextResponse.json({ success: false, message: "Failed to load profile" }, { status: 500 });
  }
}

// ─── PATCH ────────────────────────────────────────────────────────────────────

export async function PATCH(req: NextRequest): Promise<NextResponse> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
    }

    let body: unknown;
    try { body = await req.json(); } catch {
      return NextResponse.json({ success: false, message: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = profileUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Validation failed", errors: formatZodErrors(parsed.error) },
        { status: 422 },
      );
    }

    const updates: Record<string, unknown> = {};

    if (parsed.data.name) updates["name"] = parsed.data.name;

    if (parsed.data.monthlyBudget !== undefined) {
      updates["monthlyBudget"] = parsed.data.monthlyBudget;
      updates["dailyBudget"] = parseFloat(
        (parsed.data.monthlyBudget / daysInCurrentMonth()).toFixed(2),
      );
    }

    if (parsed.data.dailyGoals) {
      const g = parsed.data.dailyGoals;
      if (g.calories !== undefined) updates["dailyGoals.calories"] = g.calories;
      if (g.protein  !== undefined) updates["dailyGoals.protein"]  = g.protein;
      if (g.carbs    !== undefined) updates["dailyGoals.carbs"]    = g.carbs;
      if (g.fat      !== undefined) updates["dailyGoals.fat"]      = g.fat;
      if (g.fiber    !== undefined) updates["dailyGoals.fiber"]    = g.fiber;
      // water comes in as litres from the form, stored as ml
      if (g.water    !== undefined) updates["dailyGoals.water"]    = g.water * 1000;
    }

    if (parsed.data.bodyInfo) {
      const b = parsed.data.bodyInfo;
      if (b.currentWeight !== undefined) updates["bodyInfo.currentWeight"] = b.currentWeight;
      if (b.targetWeight  !== undefined) updates["bodyInfo.targetWeight"]  = b.targetWeight;
      if (b.height        !== undefined) updates["bodyInfo.height"]        = b.height;
    }

    await dbConnect();
    const user = await User.findByIdAndUpdate(
      session.userId,
      { $set: updates },
      { new: true },
    ).lean();

    if (!user) {
      return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: "Profile updated",
      user: toPublicUser(user as unknown as Record<string, unknown>),
    });
  } catch (err) {
    console.error("[PATCH /api/profile]", err);
    return NextResponse.json({ success: false, message: "Failed to update profile" }, { status: 500 });
  }
}
