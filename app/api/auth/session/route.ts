/**
 * GET /api/auth/session
 */

import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { dbConnect } from "@/lib/db/dbConnect";
import { User } from "@/models/User";
import type { PublicUser } from "@/types/auth";

export async function GET(): Promise<NextResponse> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, message: "Not authenticated" }, { status: 401 });
    }

    await dbConnect();
    const user = await User.findById(session.userId).lean();
    if (!user) {
      const { deleteSession } = await import("@/lib/auth/session");
      await deleteSession();
      return NextResponse.json({ success: false, message: "Session expired. Please log in again." }, { status: 401 });
    }

    const publicUser: PublicUser = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      monthlyBudget: user.monthlyBudget,
      dailyBudget: user.dailyBudget,
      dailyGoals: user.dailyGoals as PublicUser["dailyGoals"],
      bodyInfo: (user.bodyInfo ?? {}) as PublicUser["bodyInfo"],
      isOnboardingCompleted: user.isOnboardingCompleted,
      createdAt: (user.createdAt as Date).toISOString(),
      updatedAt: (user.updatedAt as Date).toISOString(),
    };

    return NextResponse.json({ success: true, user: publicUser }, { status: 200 });
  } catch (err) {
    console.error("[GET /api/auth/session]", err);
    return NextResponse.json({ success: false, message: "Failed to retrieve session" }, { status: 500 });
  }
}
