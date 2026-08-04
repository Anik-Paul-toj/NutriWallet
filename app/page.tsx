/**
 * app/page.tsx
 *
 * Root entry point.
 * Checks the session server-side and redirects accordingly:
 *  - Authenticated → /dashboard
 *  - Unauthenticated → /login
 */

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/actions/auth";

export default async function HomePage() {
  const user = await getCurrentUser();
  redirect(user ? "/dashboard" : "/login");
}
