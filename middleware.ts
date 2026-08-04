/**
 * middleware.ts
 *
 * Route protection + onboarding redirect.
 *
 * Rules:
 *  1. Unauthenticated → protected route   : redirect /login
 *  2. Authenticated   → auth page          : redirect /dashboard
 *  3. Authenticated, onboarding incomplete → any app page except /onboarding : redirect /onboarding
 *
 * NOTE: Onboarding status is encoded in the JWT so we don't need a DB hit here.
 *       The JWT is refreshed (cookie updated) after onboarding completes.
 */

import { NextRequest, NextResponse } from "next/server";
import { verifyJwt } from "@/lib/auth/jwt";
import { env } from "@/config/env";

// ─── Route groups ─────────────────────────────────────────────────────────────

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/meals",
  "/goals",
  "/profile",
  "/settings",
  "/onboarding",
];

const AUTH_PATHS = ["/login", "/register", "/forgot-password"];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function isProtected(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function isAuthRoute(pathname: string): boolean {
  return AUTH_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

function isAppRoute(pathname: string): boolean {
  // Any protected route that is NOT /onboarding
  return isProtected(pathname) && !pathname.startsWith("/onboarding");
}

// ─── Middleware ───────────────────────────────────────────────────────────────

export async function middleware(req: NextRequest): Promise<NextResponse> {
  const { pathname } = req.nextUrl;

  const token = req.cookies.get(env.SESSION_COOKIE_NAME)?.value ?? null;
  const session = token ? await verifyJwt(token) : null;
  const isAuthenticated = session !== null;

  // 1. Unauthenticated user trying to reach a protected route → /login
  if (isProtected(pathname) && !isAuthenticated) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("from", pathname);
    return NextResponse.redirect(url);
  }

  // 2. Authenticated user on auth pages → /dashboard
  if (isAuthRoute(pathname) && isAuthenticated) {
    const url = req.nextUrl.clone();
    url.pathname = "/dashboard";
    url.searchParams.delete("from");
    return NextResponse.redirect(url);
  }

  // 3. Authenticated user on an app route but onboarding not done → /onboarding
  //    The JWT carries `isOnboardingCompleted` set during login/register response.
  //    We read it from the extended payload stored at sign time.
  if (isAuthenticated && isAppRoute(pathname)) {
    const extendedPayload = session as unknown as Record<string, unknown>;
    if (extendedPayload["isOnboardingCompleted"] === false) {
      const url = req.nextUrl.clone();
      url.pathname = "/onboarding";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

// ─── Config ───────────────────────────────────────────────────────────────────

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|api/|favicon\\.ico|robots\\.txt|sitemap\\.xml|.*\\.svg|.*\\.js|.*\\.webmanifest).*)",
  ],
};
