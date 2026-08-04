/**
 * config/env.ts
 *
 * Validates and exports environment variables used by the backend.
 * Provides safe fallback values during Vercel static build evaluation
 * so build phase completes without crashing when env vars are added in Vercel UI.
 */

function getEnv(name: string, fallback: string = ""): string {
  const value = process.env[name];
  if (!value) {
    if (process.env.NODE_ENV === "production" && !fallback) {
      console.warn(`[config/env] Warning: Missing environment variable "${name}".`);
    }
    return fallback;
  }
  return value;
}

export const env = {
  // MongoDB
  get MONGODB_URI(): string {
    return getEnv("MONGODB_URI", "");
  },

  // JWT
  get JWT_SECRET(): string {
    return getEnv("JWT_SECRET", "nutriwallet_jwt_fallback_secret_key_2026");
  },

  // App
  get APP_URL(): string {
    return getEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000");
  },
  get NODE_ENV(): string {
    return getEnv("NODE_ENV", "development");
  },

  // Session cookie
  SESSION_MAX_AGE: parseInt(getEnv("SESSION_MAX_AGE", "604800"), 10),
  SESSION_COOKIE_NAME: "nw_session",
} as const;
