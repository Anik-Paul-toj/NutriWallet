/**
 * app/(app)/onboarding/page.tsx
 *
 * 5-step onboarding wizard.
 * Uses the existing design system — GlassCard, GradientCard, Input, Button.
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight, Check, ChevronLeft, Loader2,
  Salad, Wallet, Weight, Zap,
} from "lucide-react";

import { GlassCard } from "@/components/glass-card";
import { GradientCard } from "@/components/gradient-card";
import { Input } from "@/components/input";
import { Button } from "@/components/button";
import { ProgressBar } from "@/components/progress-bar";
import { useAuthStore } from "@/store/use-auth-store";
import { onboardingSchema, type OnboardingSchema } from "@/lib/validations/auth";
import type { PublicUser } from "@/types/auth";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function daysInCurrentMonth(): number {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
}

// ─── Step indicator ───────────────────────────────────────────────────────────

function StepDots({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center justify-center gap-2">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`h-2 rounded-full transition-all duration-300 ${
            i < current
              ? "w-6 bg-gradient-to-r from-violet-500 to-cyan-400"
              : i === current
              ? "w-6 bg-white/60"
              : "w-2 bg-white/20"
          }`}
        />
      ))}
    </div>
  );
}

// ─── Field with label ─────────────────────────────────────────────────────────

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label className="text-sm font-medium text-white/75">{label}</label>
        {hint && <span className="text-xs text-white/40">{hint}</span>}
      </div>
      {children}
      {error && <p role="alert" className="text-xs text-rose-400">{error}</p>}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

const TOTAL_STEPS = 5;

export default function OnboardingPage() {
  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { login } = useAuthStore();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    watch,
    trigger,
    formState: { errors },
  } = useForm<OnboardingSchema>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      dailyGoals: { calories: 2000, protein: 150, carbs: 250, fat: 65, fiber: 25, water: 2.5 },
      monthlyBudget: 500,
      bodyInfo: {},
    },
    mode: "onChange",
  });

  const monthlyBudget = watch("monthlyBudget") ?? 0;
  const dailyBudget = monthlyBudget > 0
    ? (monthlyBudget / daysInCurrentMonth()).toFixed(2)
    : "0.00";

  // ── Step navigation ────────────────────────────────────────────────────────

  const STEP_FIELDS: (keyof OnboardingSchema | string)[][] = [
    [],                                                                   // Step 0 — welcome, no validation
    ["dailyGoals.calories","dailyGoals.protein","dailyGoals.carbs","dailyGoals.fat","dailyGoals.fiber","dailyGoals.water"],
    ["monthlyBudget"],
    [],                                                                   // Step 3 — body info (all optional)
    [],                                                                   // Step 4 — finish
  ];

  async function nextStep() {
    const fields = STEP_FIELDS[step] as Parameters<typeof trigger>[0];
    const valid = fields && fields.length > 0 ? await trigger(fields) : true;
    if (valid) setStep((s) => Math.min(s + 1, TOTAL_STEPS - 1));
  }

  function prevStep() {
    setStep((s) => Math.max(s - 1, 0));
  }

  // ── Final submit ───────────────────────────────────────────────────────────

  async function onSubmit(data: OnboardingSchema) {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/onboarding", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });

      const json = (await res.json()) as { success: boolean; user?: PublicUser; message?: string };

      if (!json.success || !json.user) {
        setSubmitError(json.message ?? "Something went wrong. Please try again.");
        return;
      }

          // Hydrate the auth store with the updated user (isOnboardingCompleted: true)
      login(json.user);
      setStep(4); // move to success step
    } catch {
      setSubmitError("Network error. Please check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  // ── Step 0 — Welcome ───────────────────────────────────────────────────────

  if (step === 0) {
    return (
      <OnboardingShell step={step}>
        <div className="flex flex-col items-center gap-6 py-4 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-[28px] bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 shadow-glow">
            <Zap size={40} className="text-white" />
          </div>
          <div>
            <h1 className="font-display text-3xl font-bold text-white">
              Welcome to NutriWallet
            </h1>
            <p className="mt-3 text-base leading-relaxed text-white/60">
              We&apos;ll personalise your nutrition targets and daily food budget so every
              meal decision is optimised — for your body and your wallet.
            </p>
          </div>

          <div className="grid w-full gap-3 sm:grid-cols-3">
            {[
              { icon: <Salad size={20} className="text-violet-300" />, label: "Nutrition goals", desc: "Set calories, macros, hydration" },
              { icon: <Wallet size={20} className="text-cyan-300" />, label: "Budget", desc: "Monthly food spend target" },
              { icon: <Weight size={20} className="text-emerald-300" />, label: "Body info", desc: "Current and target weight" },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-white/10 bg-white/5 p-4 text-left">
                <div className="mb-2">{item.icon}</div>
                <div className="text-sm font-medium text-white">{item.label}</div>
                <div className="mt-0.5 text-xs text-white/50">{item.desc}</div>
              </div>
            ))}
          </div>

          <Button size="lg" className="w-full max-w-xs" onClick={nextStep} leadingIcon={<ArrowRight size={16} />}>
            Let&apos;s get started
          </Button>
        </div>
      </OnboardingShell>
    );
  }

  // ── Step 4 — Success ───────────────────────────────────────────────────────

  if (step === 4) {
    return (
      <OnboardingShell step={step}>
        <div className="flex flex-col items-center gap-6 py-6 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-cyan-400 shadow-glow">
            <Check size={40} className="text-white" strokeWidth={3} />
          </div>
          <div>
            <h2 className="font-display text-3xl font-bold text-white">You&apos;re all set!</h2>
            <p className="mt-2 text-white/60">
              Your nutrition targets and budget are saved. Time to take control.
            </p>
          </div>
          <Button
            size="lg"
            className="w-full max-w-xs"
            onClick={() => {
              router.refresh(); // flush middleware cache so new JWT is read
              router.push("/dashboard");
            }}
            leadingIcon={<ArrowRight size={16} />}
          >
            Go to Dashboard
          </Button>
        </div>
      </OnboardingShell>
    );
  }

  // ── Steps 1–3 — Form ───────────────────────────────────────────────────────

  return (
    <OnboardingShell step={step}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        {/* ── Step 1 — Nutrition goals ── */}
        {step === 1 && (
          <div className="space-y-4">
            <SectionHeader
              icon={<Salad size={20} className="text-violet-300" />}
              title="Nutrition goals"
              subtitle="Enter your daily targets. You can edit these anytime in your profile."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Daily Calories" hint="kcal" error={errors.dailyGoals?.calories?.message}>
                <Input type="number" placeholder="e.g. 2000" {...register("dailyGoals.calories")} />
              </Field>
              <Field label="Protein" hint="grams" error={errors.dailyGoals?.protein?.message}>
                <Input type="number" placeholder="e.g. 150" {...register("dailyGoals.protein")} />
              </Field>
              <Field label="Carbohydrates" hint="grams" error={errors.dailyGoals?.carbs?.message}>
                <Input type="number" placeholder="e.g. 250" {...register("dailyGoals.carbs")} />
              </Field>
              <Field label="Fat" hint="grams" error={errors.dailyGoals?.fat?.message}>
                <Input type="number" placeholder="e.g. 65" {...register("dailyGoals.fat")} />
              </Field>
              <Field label="Fiber" hint="grams" error={errors.dailyGoals?.fiber?.message}>
                <Input type="number" placeholder="e.g. 25" {...register("dailyGoals.fiber")} />
              </Field>
              <Field label="Water" hint="litres" error={errors.dailyGoals?.water?.message}>
                <Input type="number" step="0.1" placeholder="e.g. 2.5" {...register("dailyGoals.water")} />
              </Field>
            </div>
          </div>
        )}

        {/* ── Step 2 — Budget ── */}
        {step === 2 && (
          <div className="space-y-4">
            <SectionHeader
              icon={<Wallet size={20} className="text-cyan-300" />}
              title="Monthly food budget"
              subtitle="Set your total monthly budget for food. We'll calculate your daily allowance automatically."
            />
            <Field label="Monthly Budget" error={errors.monthlyBudget?.message}>
              <Input type="number" placeholder="e.g. 500" {...register("monthlyBudget")} />
            </Field>

            {/* Live preview */}
            <GradientCard>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs uppercase tracking-[0.3em] text-white/55">Daily budget</div>
                  <div className="mt-1 font-display text-3xl font-bold text-white">
                    ₹{dailyBudget}
                  </div>
                  <div className="mt-0.5 text-xs text-white/50">
                    ₹{monthlyBudget > 0 ? Number(monthlyBudget).toFixed(2) : "0.00"} ÷ {daysInCurrentMonth()} days this month
                  </div>
                </div>
                <Wallet size={36} className="text-white/30" />
              </div>
              <div className="mt-4">
                <ProgressBar
                  value={Math.min(Number(monthlyBudget), 1000)}
                  max={1000}
                  tone="cyan"
                  label="Budget level"
                />
              </div>
            </GradientCard>
          </div>
        )}

        {/* ── Step 3 — Body info ── */}
        {step === 3 && (
          <div className="space-y-4">
            <SectionHeader
              icon={<Weight size={20} className="text-emerald-300" />}
              title="Body information"
              subtitle="All fields are optional. This helps us show you personalised insights."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Current Weight" hint="kg (optional)" error={errors.bodyInfo?.currentWeight?.message}>
                <Input type="number" step="0.1" placeholder="e.g. 75" {...register("bodyInfo.currentWeight")} />
              </Field>
              <Field label="Target Weight" hint="kg (optional)" error={errors.bodyInfo?.targetWeight?.message}>
                <Input type="number" step="0.1" placeholder="e.g. 70" {...register("bodyInfo.targetWeight")} />
              </Field>
              <Field label="Height" hint="cm (optional)" error={errors.bodyInfo?.height?.message}>
                <Input type="number" placeholder="e.g. 175" {...register("bodyInfo.height")} />
              </Field>
            </div>
          </div>
        )}

        {/* Global submit error */}
        {submitError && (
          <div role="alert" className="mt-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            {submitError}
          </div>
        )}

        {/* Navigation */}
        <div className="mt-6 flex items-center justify-between gap-3">
          <Button type="button" variant="ghost" onClick={prevStep} leadingIcon={<ChevronLeft size={16} />}>
            Back
          </Button>
          {step < 3 ? (
            <Button type="button" onClick={nextStep} leadingIcon={<ArrowRight size={16} />}>
              Continue
            </Button>
          ) : (
            <Button
              type="submit"
              disabled={isSubmitting}
              leadingIcon={isSubmitting ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
            >
              {isSubmitting ? "Saving…" : "Finish setup"}
            </Button>
          )}
        </div>
      </form>
    </OnboardingShell>
  );
}

// ─── Shell ────────────────────────────────────────────────────────────────────

function OnboardingShell({ step, children }: { step: number; children: React.ReactNode }) {
  const stepLabels = ["Welcome", "Nutrition", "Budget", "Body", "Done"];
  return (
    <div className="flex min-h-[calc(100vh-72px)] items-start justify-center px-4 py-8 md:items-center">
      <div className="w-full max-w-2xl space-y-6">
        {/* Header */}
        <div className="space-y-3 text-center">
          <div className="text-xs uppercase tracking-[0.3em] text-white/45">
            {step < 4 ? `Step ${step + 1} of ${TOTAL_STEPS}` : "Complete"}
          </div>
          <StepDots current={step} total={TOTAL_STEPS} />
          <div className="flex justify-center gap-1 text-xs text-white/35">
            {stepLabels.map((label, i) => (
              <span
                key={label}
                className={`px-2 py-0.5 rounded-full transition-colors ${
                  i === step ? "bg-white/10 text-white/80" : ""
                }`}
              >
                {label}
              </span>
            ))}
          </div>
        </div>

        <GlassCard className="p-6 md:p-8">{children}</GlassCard>
      </div>
    </div>
  );
}

function SectionHeader({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle: string }) {
  return (
    <div className="mb-2 flex items-start gap-3">
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/8">
        {icon}
      </div>
      <div>
        <h2 className="font-display text-xl font-semibold text-white">{title}</h2>
        <p className="mt-0.5 text-sm text-white/55">{subtitle}</p>
      </div>
    </div>
  );
}
