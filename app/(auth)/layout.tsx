/**
 * app/(auth)/layout.tsx
 *
 * Shared layout for all auth pages (login, register, forgot-password).
 * Full-screen centred container using the existing design tokens.
 * No AppShell — auth pages have their own standalone presentation.
 */

import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center px-4 py-12">
      {/* Decorative aurora blobs — same ones used on the dashboard */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -left-32 -top-32 h-[520px] w-[520px] rounded-full bg-violet-500/20 blur-[120px]" />
        <div className="absolute -right-32 top-0 h-[400px] w-[400px] rounded-full bg-cyan-400/14 blur-[100px]" />
        <div className="absolute bottom-0 left-1/4 h-[320px] w-[320px] rounded-full bg-emerald-400/10 blur-[90px]" />
      </div>

      {children}
    </main>
  );
}
