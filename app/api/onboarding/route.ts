/**
 * PATCH /api/onboarding
 *
 * Saves onboarding data for the authenticated user and marks onboarding complete.
 * Water input is in litres (from the form) — stored as ml in the DB.
 */

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { dbConnect } from "@/lib/db/dbConnect";
import { User } from "@/models/User";
import { onboardingSchema, formatZodErrors } from "@/lib/validations/auth";
import type { PublicUser } from "@/types/auth";

function daysInCurrentMonth(): number {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
}

export async function PATCH(req: NextRequest): Promise<NextResponse> {
  try {
    // ── Auth ───────────────────────────────────────────────────────────────────
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
    }

    // ── Parse + validate ───────────────────────────────────────────────────────
    let body: unknown;
    try { body = await req.json(); } catch {
      return NextResponse.json({ success: false, message: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = onboardingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Validation failed", errors: formatZodErrors(parsed.error) },
        { status: 422 },
      );
    }

    const { dailyGoals, monthlyBudget, bodyInfo } = parsed.data;

    // Convert water from litres → ml for storage
    const waterMl = dailyGoals.water * 1000;
    const dailyBudget = parseFloat((monthlyBudget / daysInCurrentMonth()).toFixed(2));

    // ── Update user ────────────────────────────────────────────────────────────
    await dbConnect();
    const user = await User.findByIdAndUpdate(
      session.userId,
      {
        $set: {
          "dailyGoals.calories": dailyGoals.calories,
          "dailyGoals.protein":  dailyGoals.protein,
          "dailyGoals.carbs":    dailyGoals.carbs,
          "dailyGoals.fat":      dailyGoals.fat,
          "dailyGoals.fiber":    dailyGoals.fiber,
          "dailyGoals.water":    waterMl,
          monthlyBudget,
          dailyBudget,
          "bodyInfo.currentWeight": bodyInfo.currentWeight,
          "bodyInfo.targetWeight":  bodyInfo.targetWeight,
          "bodyInfo.height":        bodyInfo.height,
          isOnboardingCompleted: true,
        },
      },
      { new: true },
    ).lean();

    if (!user) {
      return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
    }

    const publicUser: PublicUser = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      monthlyBudget: user.monthlyBudget,
      dailyBudget: user.dailyBudget,
      dailyGoals: user.dailyGoals as PublicUser["dailyGoals"],
      bodyInfo: user.bodyInfo as PublicUser["bodyInfo"],
      isOnboardingCompleted: user.isOnboardingCompleted,
      createdAt: (user.createdAt as Date).toISOString(),
      updatedAt: (user.updatedAt as Date).toISOString(),
    };

    // ── Reissue JWT cookie with isOnboardingCompleted: true ────────────────────
    // The middleware reads this flag from the cookie — without refreshing it,
    // every navigation to /dashboard would loop back to /onboarding.
    const { createSession } = await import("@/lib/auth/session");
    await createSession(
      {
        userId: publicUser.id,
        email: publicUser.email,
        name: publicUser.name,
        isOnboardingCompleted: true,
      },
      true, // persistent cookie
    );

    return NextResponse.json({ success: true, message: "Onboarding complete!", user: publicUser }, { status: 200 });
  } catch (err) {
    console.error("[PATCH /api/onboarding]", err);
    return NextResponse.json({ success: false, message: "An unexpected error occurred." }, { status: 500 });
  }
}
