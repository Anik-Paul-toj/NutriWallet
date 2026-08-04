/**
 * lib/auth/session.ts
 *
 * Cookie-based session management.
 *
 * - `createSession`   — signs a JWT and sets the HttpOnly cookie on a response.
 * - `getSession`      — reads and verifies the cookie from a request.
 * - `deleteSession`   — clears the cookie (logout).
 */

import { cookies } from "next/headers";
import { signJwt, verifyJwt } from "@/lib/auth/jwt";
import { env } from "@/config/env";
import type { SessionPayload, PublicUser, Session } from "@/types/auth";

// ─── Cookie options ───────────────────────────────────────────────────────────

function buildCookieOptions(maxAge: number) {
  return {
    name: env.SESSION_COOKIE_NAME,
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

// ─── Create ───────────────────────────────────────────────────────────────────

/**
 * Signs a JWT and sets it as an HttpOnly cookie.
 *
 * @param payload     - Session data to embed.
 * @param rememberMe  - If true, persists for SESSION_MAX_AGE; otherwise session cookie.
 */
export async function createSession(
  payload: Omit<SessionPayload, "iat" | "exp">,
  rememberMe = false,
): Promise<void> {
  const maxAge = rememberMe ? env.SESSION_MAX_AGE : 0; // 0 = session cookie
  const token = await signJwt(payload, rememberMe ? maxAge : env.SESSION_MAX_AGE);

  const cookieStore = await cookies();
  cookieStore.set({
    ...buildCookieOptions(maxAge),
    value: token,
  });
}

// ─── Get ──────────────────────────────────────────────────────────────────────

/**
 * Reads and verifies the session cookie.
 * Returns `null` if the cookie is absent, expired, or invalid.
 */
export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(env.SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyJwt(token);
}

// ─── Delete ───────────────────────────────────────────────────────────────────

/** Clears the session cookie (logout). */
export async function deleteSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set({
    ...buildCookieOptions(0),
    value: "",
    expires: new Date(0),
  });
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Builds a public Session object from a payload + user document. */
export function buildSession(user: PublicUser, maxAge = env.SESSION_MAX_AGE): Session {
  return {
    user,
    expiresAt: new Date(Date.now() + maxAge * 1000).toISOString(),
  };
}
