"use server";

import { getSession } from "@/lib/auth/session";
import { dbConnect } from "@/lib/db/dbConnect";
import { User } from "@/models/User";
import type { PublicUser, Session } from "@/types/auth";
import { env } from "@/config/env";

export interface ActionResult<T = void> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Record<string, string[]>;
}

// ─── getCurrentUser ───────────────────────────────────────────────────────────

export async function getCurrentUser(): Promise<PublicUser | null> {
  try {
    const session = await getSession();
    if (!session) return null;

    await dbConnect();
    const user = await User.findById(session.userId).lean();
    if (!user) return null;

    return {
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
  } catch {
    return null;
  }
}

// ─── getSessionAction ─────────────────────────────────────────────────────────

export async function getSessionAction(): Promise<Session | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  return {
    user,
    expiresAt: new Date(Date.now() + env.SESSION_MAX_AGE * 1000).toISOString(),
  };
}

// ─── requireUser ─────────────────────────────────────────────────────────────

export async function requireUser(): Promise<PublicUser> {
  const user = await getCurrentUser();
  if (!user) {
    const { redirect } = await import("next/navigation");
    redirect("/login");
  }
  return user!;
}
