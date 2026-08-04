/**
 * lib/auth/jwt.ts
 *
 * JWT utilities using the `jose` library (Web Crypto API — Edge compatible).
 * Signs and verifies tokens that are stored inside the session cookie.
 */

import { SignJWT, jwtVerify, type JWTPayload } from "jose";
import { env } from "@/config/env";
import type { SessionPayload } from "@/types/auth";

// ─── Secret ───────────────────────────────────────────────────────────────────

function getSecret(): Uint8Array {
  return new TextEncoder().encode(env.JWT_SECRET);
}

// ─── Sign ─────────────────────────────────────────────────────────────────────

/**
 * Creates a signed JWT for the given payload.
 *
 * @param payload  - Data to embed in the token.
 * @param maxAge   - Lifetime in seconds (default: SESSION_MAX_AGE from env).
 */
export async function signJwt(
  payload: Omit<SessionPayload, "iat" | "exp">,
  maxAge: number = env.SESSION_MAX_AGE,
): Promise<string> {
  const secret = getSecret();

  return new SignJWT(payload as JWTPayload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${maxAge}s`)
    .setIssuer("nutriwallet")
    .setAudience("nutriwallet-client")
    .sign(secret);
}

// ─── Verify ───────────────────────────────────────────────────────────────────

/**
 * Verifies a JWT string and returns the decoded payload.
 * Returns `null` if the token is invalid or expired.
 */
export async function verifyJwt(token: string): Promise<SessionPayload | null> {
  try {
    const secret = getSecret();
    const { payload } = await jwtVerify(token, secret, {
      issuer: "nutriwallet",
      audience: "nutriwallet-client",
    });

    return payload as unknown as SessionPayload;
  } catch {
    // Expired, malformed, or wrong signature — treat as unauthenticated.
    return null;
  }
}
