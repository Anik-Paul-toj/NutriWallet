import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/actions/auth";

export default async function AppLayout({ children }: { children: ReactNode }) {
  // Server-side auth guard — redirects to /login if no valid session.
  await requireUser();

  return <AppShell>{children}</AppShell>;
}
