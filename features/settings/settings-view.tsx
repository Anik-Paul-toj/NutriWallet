"use client";

import { Bell, Cloud, Database, Lock, Palette, Smartphone } from "lucide-react";
import { GlassCard } from "@/components/glass-card";
import { Toggle } from "@/components/toggle";
import { useState } from "react";
import { Button } from "@/components/button";

export function SettingsView() {
  const [alerts, setAlerts] = useState(true);
  const [backup, setBackup] = useState(true);
  const [autoSync, setAutoSync] = useState(true);

  return (
    <div className="space-y-6 px-4 py-4 md:px-6 lg:px-8 lg:py-8">
      <div>
        <div className="text-xs uppercase tracking-[0.3em] text-white/55">Settings</div>
        <h1 className="mt-2 font-display text-4xl font-semibold text-white">Fine-tune the NutriWallet operating system</h1>
      </div>

      <section className="grid gap-4 xl:grid-cols-2">
        <GlassCard className="space-y-4">
          <div className="flex items-center gap-3 text-lg font-semibold text-white"><Bell className="h-5 w-5 text-cyan-300" /> Notifications</div>
          <div className="grid gap-3">
            <Toggle checked={alerts} onCheckedChange={setAlerts} label="Budget alerts" />
            <Toggle checked={autoSync} onCheckedChange={setAutoSync} label="Meal sync" />
          </div>
        </GlassCard>
        <GlassCard className="space-y-4">
          <div className="flex items-center gap-3 text-lg font-semibold text-white"><Palette className="h-5 w-5 text-violet-300" /> Appearance</div>
          <p className="text-sm leading-6 text-white/72">Theme mode is handled globally. The visual system retains the same premium glass structure in both variants.</p>
          <Button variant="secondary" className="w-full md:w-auto">Open theme controls</Button>
        </GlassCard>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <GlassCard className="space-y-3"><Smartphone className="h-5 w-5 text-cyan-300" /><div className="text-lg font-semibold text-white">PWA</div><p className="text-sm text-white/70">Install prompt, home screen icon, and app-like shell are active.</p></GlassCard>
        <GlassCard className="space-y-3"><Database className="h-5 w-5 text-emerald-300" /><div className="text-lg font-semibold text-white">Local state</div><p className="text-sm text-white/70">UI state persists locally for a fast resume experience.</p></GlassCard>
        <GlassCard className="space-y-3"><Cloud className="h-5 w-5 text-cyan-300" /><div className="text-lg font-semibold text-white">Sync</div><p className="text-sm text-white/70">Offline-first interactions remain visible and recoverable.</p></GlassCard>
        <GlassCard className="space-y-3"><Lock className="h-5 w-5 text-violet-300" /><div className="text-lg font-semibold text-white">Privacy</div><p className="text-sm text-white/70">Sensitive information stays on-device in this frontend build.</p></GlassCard>
      </section>

      <GlassCard className="space-y-4">
        <div className="text-xs uppercase tracking-[0.3em] text-white/55">Data handling</div>
        <p className="text-sm leading-6 text-white/72">NutriWallet is designed to show budget and nutrition context clearly, with no backend assumptions baked into the UI layer.</p>
      </GlassCard>
    </div>
  );
}
