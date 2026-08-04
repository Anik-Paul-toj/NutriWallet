/**
 * config/env.ts
 *
 * Validates and exports all environment variables used by the backend.
 * Throws a descriptive error at startup if a required variable is missing.
 * Import this wherever you need env vars — never use process.env directly.
 */

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `[config/env] Missing required environment variable: "${name}". ` +
        `Add it to your .env.local file.`,
    );
  }
  return value;
}

function optionalEnv(name: string, fallback: string): string {
  return process.env[name] ?? fallback;
}

export const env = {
  // MongoDB
  MONGODB_URI: requireEnv("MONGODB_URI"),

  // JWT
  JWT_SECRET: requireEnv("JWT_SECRET"),

  // App
  APP_URL: optionalEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000"),
  NODE_ENV: optionalEnv("NODE_ENV", "development"),

  // Session cookie
  SESSION_MAX_AGE: parseInt(optionalEnv("SESSION_MAX_AGE", "604800"), 10), // 7 days in seconds
  SESSION_COOKIE_NAME: "nw_session",
} as const;
