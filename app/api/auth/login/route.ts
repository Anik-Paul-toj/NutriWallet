/**
 * POST /api/auth/login
 */

import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db/dbConnect";
import { User } from "@/models/User";
import { loginSchema, formatZodErrors } from "@/lib/validations/auth";
import { createSession, buildSession } from "@/lib/auth/session";
import type { PublicUser, AuthResponse } from "@/types/auth";

export async function POST(req: NextRequest): Promise<NextResponse<AuthResponse>> {
  try {
    let body: unknown;
    try { body = await req.json(); } catch {
      return NextResponse.json({ success: false, message: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Validation failed", errors: formatZodErrors(parsed.error) },
        { status: 422 },
      );
    }

    const { email, password, rememberMe } = parsed.data;

    await dbConnect();

    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      return NextResponse.json({ success: false, message: "Invalid email or password" }, { status: 401 });
    }

    const passwordMatch = await user.comparePassword(password);
    if (!passwordMatch) {
      return NextResponse.json({ success: false, message: "Invalid email or password" }, { status: 401 });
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
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
    };

    // Embed isOnboardingCompleted in JWT so middleware can check without a DB hit
    await createSession(
      {
        userId: publicUser.id,
        email: publicUser.email,
        name: publicUser.name,
        isOnboardingCompleted: publicUser.isOnboardingCompleted,
      },
      rememberMe ?? false,
    );

    const session = buildSession(publicUser);

    return NextResponse.json(
      { success: true, message: "Welcome back!", user: publicUser, session: { expiresAt: session.expiresAt } },
      { status: 200 },
    );
  } catch (err) {
    console.error("[POST /api/auth/login]", err);
    return NextResponse.json({ success: false, message: "An unexpected error occurred." }, { status: 500 });
  }
}
