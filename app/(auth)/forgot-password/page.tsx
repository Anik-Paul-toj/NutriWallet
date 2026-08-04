/**
 * app/(auth)/forgot-password/page.tsx
 *
 * Forgot password flow — structure only (no email implementation yet).
 * Shows email input, validates it, then displays a "check your email" state.
 * Wire in an email provider (Resend, SendGrid, etc.) when ready.
 */

"use client";

import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { ArrowLeft, Loader2, Mail, Zap } from "lucide-react";

import { GlassCard } from "@/components/glass-card";
import { Input } from "@/components/input";
import { Button } from "@/components/button";
import { forgotPasswordSchema, type ForgotPasswordSchema } from "@/lib/validations/auth";

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordSchema>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(data: ForgotPasswordSchema) {
    setIsLoading(true);
    // TODO: call POST /api/auth/forgot-password once email provider is integrated.
    // Simulate network delay for now.
    await new Promise((resolve) => setTimeout(resolve, 800));
    setSubmittedEmail(data.email);
    setSubmitted(true);
    setIsLoading(false);
  }

  return (
    <div className="w-full max-w-md">
      {/* Brand */}
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 shadow-glow">
          <Zap size={24} className="text-white" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Reset your password
          </h1>
          <p className="mt-1 text-sm text-white/50">
            We&apos;ll send you a reset link
          </p>
        </div>
      </div>

      <GlassCard className="p-6">
        {submitted ? (
          /* ── Success state ─────────────────────────────────────────────── */
          <div className="flex flex-col items-center gap-4 py-2 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-300">
              <Mail size={28} />
            </div>
            <div>
              <p className="font-semibold text-white">Check your inbox</p>
              <p className="mt-1 text-sm text-white/50">
                If an account exists for{" "}
                <span className="text-white/80">{submittedEmail}</span>, you&apos;ll
                receive a password reset link shortly.
              </p>
            </div>
            <p className="text-xs text-white/35">
              Didn&apos;t receive it? Check your spam folder or{" "}
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="text-violet-400 hover:text-violet-300 transition-colors"
              >
                try again
              </button>
              .
            </p>
          </div>
        ) : (
          /* ── Form state ────────────────────────────────────────────────── */
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="text-sm font-medium text-white/70">
                Email address
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                aria-invalid={!!errors.email}
                {...register("email")}
              />
              {errors.email && (
                <p role="alert" className="text-xs text-rose-400">
                  {errors.email.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="mt-1 w-full"
              disabled={isLoading}
              leadingIcon={
                isLoading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Mail size={16} />
                )
              }
            >
              {isLoading ? "Sending…" : "Send reset link"}
            </Button>
          </form>
        )}
      </GlassCard>

      {/* Back link */}
      <div className="mt-6 flex justify-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-sm text-white/50 hover:text-white/80 transition-colors"
        >
          <ArrowLeft size={14} />
          Back to sign in
        </Link>
      </div>
    </div>
  );
}
