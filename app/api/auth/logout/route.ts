/**
 * POST /api/auth/logout
 *
 * Clears the session cookie. No body required.
 */

import { NextResponse } from "next/server";
import { deleteSession } from "@/lib/auth/session";

export async function POST(): Promise<NextResponse> {
  try {
    await deleteSession();
    return NextResponse.json(
      { success: true, message: "Logged out successfully" },
      { status: 200 },
    );
  } catch (err) {
    console.error("[POST /api/auth/logout]", err);
    return NextResponse.json(
      { success: false, message: "Logout failed. Please try again." },
      { status: 500 },
    );
  }
}
