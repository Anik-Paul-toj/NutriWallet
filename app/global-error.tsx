"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "@/components/button";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#07070b] text-white flex items-center justify-center p-4">
        <div className="glass-card max-w-lg rounded-[32px] p-8 text-center border border-rose-500/20 bg-rose-950/20 shadow-2xl space-y-6">
          <div className="text-xs uppercase tracking-[0.3em] text-white/50">Global Application Exception</div>
          <h1 className="font-display text-3xl font-semibold text-white">Application Exception</h1>
          <p className="text-sm text-white/70">NutriWallet encountered a critical error. Resetting will restore the application state.</p>
          <Button onClick={reset} leadingIcon={<RefreshCw className="h-4 w-4" />}>
            Reset NutriWallet
          </Button>
        </div>
      </body>
    </html>
  );
}
