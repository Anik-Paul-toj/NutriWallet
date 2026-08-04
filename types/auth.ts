/**
 * types/auth.ts
 *
 * Shared TypeScript types for authentication, session, and user data.
 * These are plain objects — not Mongoose documents.
 */

// ─── Daily Goals ──────────────────────────────────────────────────────────────

export interface DailyGoals {
  calories: number;
  protein: number;  // grams
  carbs: number;    // grams
  fat: number;      // grams
  fiber: number;    // grams
  water: number;    // ml
}

// ─── Body Info ────────────────────────────────────────────────────────────────

export interface BodyInfo {
  currentWeight?: number; // kg
  targetWeight?: number;  // kg
  height?: number;        // cm
}

// ─── User ─────────────────────────────────────────────────────────────────────

/** Public user shape — safe to send to the client (no password). */
export interface PublicUser {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  monthlyBudget: number;
  dailyBudget: number;
  dailyGoals: DailyGoals;
  bodyInfo: BodyInfo;
  isOnboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

// ─── Onboarding ───────────────────────────────────────────────────────────────

export interface OnboardingData {
  // Step 2 — Nutrition goals
  dailyGoals: DailyGoals;
  // Step 3 — Budget
  monthlyBudget: number;
  // Step 4 — Body info
  bodyInfo: BodyInfo;
}

// ─── Profile update ───────────────────────────────────────────────────────────

export interface ProfileUpdateData {
  dailyGoals?: Partial<DailyGoals>;
  monthlyBudget?: number;
  bodyInfo?: Partial<BodyInfo>;
  name?: string;
  avatar?: string;
}

// ─── Session ──────────────────────────────────────────────────────────────────

/** JWT payload stored inside the session cookie. */
export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  isOnboardingCompleted: boolean;
  iat?: number;
  exp?: number;
}

/** Full session object returned to the client. */
export interface Session {
  user: PublicUser;
  expiresAt: string;
}

// ─── API response shapes ──────────────────────────────────────────────────────

export interface AuthSuccessResponse {
  success: true;
  message: string;
  user: PublicUser;
  session: {
    expiresAt: string;
  };
}

export interface AuthErrorResponse {
  success: false;
  message: string;
  errors?: Record<string, string[]>;
}

export type AuthResponse = AuthSuccessResponse | AuthErrorResponse;

// ─── Form input types ─────────────────────────────────────────────────────────

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface LoginInput {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface ForgotPasswordInput {
  email: string;
}
