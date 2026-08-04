"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Bell, Check, CreditCard, Globe2, Loader2,
  MoonStar, Pencil, Shield, Smartphone, X, LogOut,
} from "lucide-react";

import { GlassCard } from "@/components/glass-card";
import { Input } from "@/components/input";
import { Button } from "@/components/button";
import { Toggle } from "@/components/toggle";
import { useAuthStore } from "@/store/use-auth-store";
import { useAuth } from "@/hooks/use-auth";
import { profileUpdateSchema, type ProfileUpdateSchema } from "@/lib/validations/auth";
import type { PublicUser } from "@/types/auth";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function mlToL(ml: number): number {
  return parseFloat((ml / 1000).toFixed(2));
}

function initials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

// ─── Edit modal ───────────────────────────────────────────────────────────────

function EditModal({
  user,
  onClose,
  onSaved,
}: {
  user: PublicUser;
  onClose: () => void;
  onSaved: (updated: PublicUser) => void;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileUpdateSchema>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      name: user.name,
      monthlyBudget: user.monthlyBudget,
      dailyGoals: {
        calories: user.dailyGoals.calories,
        protein:  user.dailyGoals.protein,
        carbs:    user.dailyGoals.carbs,
        fat:      user.dailyGoals.fat,
        fiber:    user.dailyGoals.fiber,
        water:    mlToL(user.dailyGoals.water),
      },
      bodyInfo: {
        currentWeight: user.bodyInfo?.currentWeight,
        targetWeight:  user.bodyInfo?.targetWeight,
        height:        user.bodyInfo?.height,
      },
    },
  });

  async function onSubmit(data: ProfileUpdateSchema) {
    setIsLoading(true);
    setServerError(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });
      const json = (await res.json()) as { success: boolean; user?: PublicUser; message?: string };
      if (!json.success || !json.user) {
        setServerError(json.message ?? "Failed to save. Please try again.");
        return;
      }
      onSaved(json.user);
      onClose();
    } catch {
      setServerError("Network error. Please check your connection.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-sm">
      <div className="glass-card w-full max-w-2xl rounded-[28px] p-5 md:p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <div className="text-xs uppercase tracking-[0.3em] text-white/50">Edit profile</div>
            <h2 className="mt-1 text-xl font-semibold text-white">Update your goals &amp; info</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/10 p-2 text-white/70 transition hover:bg-white/10"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-6">
          {/* Name */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-white/70">Display name</label>
            <Input placeholder="Your name" {...register("name")} />
            {errors.name && <p className="text-xs text-rose-400">{errors.name.message}</p>}
          </div>

          {/* Budget */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-white/70">Monthly Budget (₹)</label>
            <Input type="number" placeholder="e.g. 5000" {...register("monthlyBudget")} />
            {errors.monthlyBudget && <p className="text-xs text-rose-400">{errors.monthlyBudget.message}</p>}
          </div>

          {/* Nutrition goals */}
          <div>
            <div className="mb-3 text-sm font-semibold text-white/80">Daily Nutrition Goals</div>
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  { key: "calories", label: "Calories", hint: "kcal" },
                  { key: "protein",  label: "Protein",  hint: "g" },
                  { key: "carbs",    label: "Carbs",    hint: "g" },
                  { key: "fat",      label: "Fat",      hint: "g" },
                  { key: "fiber",    label: "Fiber",    hint: "g" },
                  { key: "water",    label: "Water",    hint: "L" },
                ] as const
              ).map(({ key, label, hint }) => (
                <div key={key} className="space-y-1">
                  <label className="text-xs font-medium text-white/60">
                    {label} <span className="text-white/35">({hint})</span>
                  </label>
                  <Input
                    type="number"
                    step={hint === "L" ? "0.1" : "1"}
                    {...register(`dailyGoals.${key}`)}
                  />
                  {errors.dailyGoals?.[key] && (
                    <p className="text-xs text-rose-400">{errors.dailyGoals[key]?.message}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Body info */}
          <div>
            <div className="mb-3 text-sm font-semibold text-white/80">Body Information (optional)</div>
            <div className="grid gap-3 sm:grid-cols-3">
              {(
                [
                  { key: "currentWeight", label: "Current Weight (kg)" },
                  { key: "targetWeight",  label: "Target Weight (kg)" },
                  { key: "height",        label: "Height (cm)" },
                ] as const
              ).map(({ key, label }) => (
                <div key={key} className="space-y-1">
                  <label className="text-xs font-medium text-white/60">{label}</label>
                  <Input type="number" step="0.1" {...register(`bodyInfo.${key}`)} />
                </div>
              ))}
            </div>
          </div>

          {serverError && (
            <div role="alert" className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
              {serverError}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
            <Button
              type="submit"
              disabled={isLoading}
              leadingIcon={isLoading ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
            >
              {isLoading ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Stat tile ────────────────────────────────────────────────────────────────

function Stat({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="rounded-[22px] border border-white/10 bg-white/7 p-4">
      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-white/55">
        {icon}
        {label}
      </div>
      <div className="mt-3 text-sm font-medium text-white">{value}</div>
    </div>
  );
}

// ─── Main view ────────────────────────────────────────────────────────────────

export function ProfileView() {
  const { user, setUser } = useAuthStore();
  const { logout, isLoading: isLoggingOut } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [sync, setSync] = useState(true);

  if (!user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-white/80" />
      </div>
    );
  }

  const g = user.dailyGoals;

  function handleSaved(updated: PublicUser) {
    setUser(updated);
  }

  return (
    <div className="space-y-6 px-4 py-4 md:px-6 lg:px-8 lg:py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-[0.3em] text-white/55">Profile</div>
          <h1 className="mt-2 font-display text-4xl font-semibold text-white">
            Your preferences, identity, and system controls
          </h1>
        </div>
        <Button
          variant="secondary"
          className="border-rose-500/30 text-rose-300 hover:bg-rose-500/20 hover:text-rose-200"
          onClick={() => logout()}
          disabled={isLoggingOut}
          leadingIcon={isLoggingOut ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
        >
          {isLoggingOut ? "Logging out..." : "Log out"}
        </Button>
      </div>

      <section className="grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
        <GlassCard className="space-y-5">
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-20 items-center justify-center rounded-[28px] bg-gradient-to-br from-violet-500 to-cyan-400 text-2xl font-semibold text-white">
              {initials(user.name)}
            </div>
            <div>
              <div className="text-xs uppercase tracking-[0.3em] text-white/55">User profile</div>
              <h2 className="mt-2 text-2xl font-semibold text-white">{user.name}</h2>
              <p className="text-sm text-white/68">{user.email}</p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <Stat label="Monthly budget"  value={`₹${user.monthlyBudget}`}         icon={<CreditCard className="h-4 w-4" />} />
            <Stat label="Daily budget"    value={`₹${user.dailyBudget}`}            icon={<Globe2 className="h-4 w-4" />} />
            <Stat label="Daily calories"  value={`${g.calories} kcal`}             icon={<Smartphone className="h-4 w-4" />} />
            <Stat label="Protein target"  value={`${g.protein} g`}                 icon={<Shield className="h-4 w-4" />} />
            {user.bodyInfo?.currentWeight && (
              <Stat label="Current weight" value={`${user.bodyInfo.currentWeight} kg`} icon={<CreditCard className="h-4 w-4" />} />
            )}
            {user.bodyInfo?.targetWeight && (
              <Stat label="Target weight"  value={`${user.bodyInfo.targetWeight} kg`}  icon={<Globe2 className="h-4 w-4" />} />
            )}
          </div>

          {/* Nutrition breakdown */}
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="mb-3 text-xs uppercase tracking-[0.25em] text-white/50">Daily nutrition targets</div>
            <div className="grid grid-cols-3 gap-2 text-sm">
              {[
                { label: "Carbs",  value: `${g.carbs}g`               },
                { label: "Fat",    value: `${g.fat}g`                  },
                { label: "Fiber",  value: `${g.fiber}g`                },
                { label: "Water",  value: `${mlToL(g.water)}L`        },
              ].map(({ label, value }) => (
                <div key={label} className="flex flex-col gap-0.5">
                  <span className="text-xs text-white/45">{label}</span>
                  <span className="font-medium text-white">{value}</span>
                </div>
              ))}
            </div>
          </div>
        </GlassCard>

        <div className="grid gap-4">
          <GlassCard className="space-y-4">
            <div className="text-xs uppercase tracking-[0.3em] text-white/55">Preferences</div>
            <div className="grid gap-3">
              <Toggle checked={notifications} onCheckedChange={setNotifications} label="Smart notifications" />
              <Toggle checked={sync} onCheckedChange={setSync} label="Background sync" />
            </div>
          </GlassCard>
          <GlassCard className="space-y-4 border-rose-500/20 bg-rose-950/10">
            <div className="text-xs uppercase tracking-[0.3em] text-rose-400">Account session</div>
            <p className="text-sm leading-6 text-white/72">
              End your active session securely. Your offline data remains saved locally on this device.
            </p>
            <Button
              variant="secondary"
              className="border-rose-500/30 text-rose-300 hover:bg-rose-500/20 hover:text-rose-100"
              onClick={() => logout()}
              disabled={isLoggingOut}
              leadingIcon={isLoggingOut ? <Loader2 size={15} className="animate-spin" /> : <LogOut size={15} />}
            >
              {isLoggingOut ? "Logging out..." : "Log out of NutriWallet"}
            </Button>
          </GlassCard>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <GlassCard className="space-y-3">
          <Bell className="h-5 w-5 text-cyan-300" />
          <div className="text-lg font-semibold text-white">Alerts</div>
          <p className="text-sm leading-6 text-white/70">
            Budget risk, hydration gaps, and meal opportunities arrive as subtle, useful signals only.
          </p>
        </GlassCard>
        <GlassCard className="space-y-3">
          <MoonStar className="h-5 w-5 text-violet-300" />
          <div className="text-lg font-semibold text-white">Dark Mode</div>
          <p className="text-sm leading-6 text-white/70">
            NutriWallet runs natively in dark mode with glass depth and contrast.
          </p>
        </GlassCard>
        <GlassCard className="space-y-3">
          <Shield className="h-5 w-5 text-emerald-300" />
          <div className="text-lg font-semibold text-white">Data trust</div>
          <p className="text-sm leading-6 text-white/70">
            Offline changes remain visible, and sync status is always explicit.
          </p>
        </GlassCard>
      </section>

      <div className="flex flex-wrap gap-3">
        <Button
          onClick={() => setEditOpen(true)}
          leadingIcon={<Pencil size={15} />}
        >
          Edit goals &amp; profile
        </Button>
      </div>

      {editOpen && (
        <EditModal
          user={user}
          onClose={() => setEditOpen(false)}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
