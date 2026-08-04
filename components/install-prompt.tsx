"use client";

import { Download, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/button";
import { usePwaInstall } from "@/hooks/use-pwa-install";

export function InstallPrompt() {
  const { deferredPrompt, isInstalled, install } = usePwaInstall();
  const [dismissed, setDismissed] = useState(false);

  if (!deferredPrompt || isInstalled || dismissed) return null;

  return (
    <div className="glass-card fixed bottom-24 right-4 z-40 w-[min(92vw,360px)] rounded-[24px] p-4 shadow-glass md:bottom-6 md:right-6">
      <div className="flex items-start gap-3">
        <div className="rounded-2xl bg-white/10 p-3 text-cyan-300">
          <Download className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <div className="text-sm font-semibold text-white">Install NutriWallet</div>
          <p className="mt-1 text-sm leading-6 text-white/68">Pin the app for instant access to your nutrition budget dashboard.</p>
          <div className="mt-4 flex gap-2">
            <Button size="sm" onClick={install}>Install</Button>
            <Button size="sm" variant="secondary" onClick={() => setDismissed(true)}>
              Later
            </Button>
          </div>
        </div>
        <button type="button" onClick={() => setDismissed(true)} className="rounded-full p-1 text-white/55 transition hover:bg-white/8 hover:text-white">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
