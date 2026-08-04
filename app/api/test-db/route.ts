/**
 * GET /api/test-db
 *
 * Temporary route — verifies the MongoDB Atlas connection is healthy.
 * Remove this route before deploying to production.
 */

import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import mongoose from "mongoose";

export async function GET(): Promise<NextResponse> {
  try {
    await connectDB();

    return NextResponse.json(
      {
        success: true,
        message: "MongoDB connection is healthy.",
        state: mongoose.connection.readyState, // 1 = connected
      },
      { status: 200 },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      {
        success: false,
        message: `MongoDB connection failed: ${message}`,
      },
      { status: 500 },
    );
  }
}
