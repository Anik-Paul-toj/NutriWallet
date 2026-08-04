"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-[80vh] items-center justify-center px-4 py-12">
      <div className="glass-card max-w-lg rounded-[32px] p-8 text-center border border-purple-500/20 bg-purple-950/20 shadow-2xl backdrop-blur-xl space-y-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-500/20 text-purple-300">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <div>
          <div className="text-xs uppercase tracking-[0.3em] text-white/50">System Notice</div>
          <h1 className="mt-2 font-display text-3xl font-semibold text-white">
            NutriWallet hit a temporary snag
          </h1>
          <p className="mt-3 text-sm leading-6 text-white/70">
            {error.message || "An unexpected error occurred while rendering this page."}
          </p>
        </div>
        <div className="flex justify-center gap-3">
          <Button onClick={reset} leadingIcon={<RefreshCw className="h-4 w-4" />}>
            Restore Page
          </Button>
        </div>
      </div>
    </main>
  );
}
