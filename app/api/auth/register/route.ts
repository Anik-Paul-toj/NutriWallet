/**
 * POST /api/auth/register
 */

import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db/dbConnect";
import { User } from "@/models/User";
import { registerSchema, formatZodErrors } from "@/lib/validations/auth";
import { createSession, buildSession } from "@/lib/auth/session";
import type { PublicUser, AuthResponse } from "@/types/auth";

export async function POST(req: NextRequest): Promise<NextResponse<AuthResponse>> {
  try {
    let body: unknown;
    try { body = await req.json(); } catch {
      return NextResponse.json({ success: false, message: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Validation failed", errors: formatZodErrors(parsed.error) },
        { status: 422 },
      );
    }

    const { name, email, password } = parsed.data;

    await dbConnect();

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return NextResponse.json(
        { success: false, message: "An account with this email already exists", errors: { email: ["This email is already registered"] } },
        { status: 409 },
      );
    }

    const user = await User.create({ name, email, password });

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

    await createSession(
      {
        userId: publicUser.id,
        email: publicUser.email,
        name: publicUser.name,
        isOnboardingCompleted: publicUser.isOnboardingCompleted,
      },
      true,
    );

    const session = buildSession(publicUser);

    return NextResponse.json(
      { success: true, message: "Account created successfully", user: publicUser, session: { expiresAt: session.expiresAt } },
      { status: 201 },
    );
  } catch (err) {
    console.error("[POST /api/auth/register]", err);
    return NextResponse.json({ success: false, message: "An unexpected error occurred." }, { status: 500 });
  }
}
