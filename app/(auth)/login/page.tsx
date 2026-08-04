/**
 * app/(auth)/login/page.tsx
 *
 * Login screen — uses the existing GlassCard, Input, and Button components.
 * Form state managed with react-hook-form + Zod resolver.
 */

"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, LogIn, Zap } from "lucide-react";
import { useState } from "react";

import { GlassCard } from "@/components/glass-card";
import { Input } from "@/components/input";
import { Button } from "@/components/button";
import { useAuth } from "@/hooks/use-auth";
import { loginSchema, type LoginSchema } from "@/lib/validations/auth";

// ─── Inner form (needs useSearchParams — wrapped in Suspense below) ───────────

function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const { isLoading, error, login } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginSchema>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", rememberMe: false },
  });

  return (
    <form onSubmit={handleSubmit(login)} noValidate className="flex flex-col gap-4">
      {/* Global error */}
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
        >
          {error}
        </div>
      )}

      {/* Email */}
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

      {/* Password */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="password" className="text-sm font-medium text-white/70">
            Password
          </label>
          <Link
            href="/forgot-password"
            className="text-xs text-violet-400 hover:text-violet-300 transition-colors"
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="••••••••"
            aria-invalid={!!errors.password}
            className="pr-11"
            {...register("password")}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors"
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        {errors.password && (
          <p role="alert" className="text-xs text-rose-400">
            {errors.password.message}
          </p>
        )}
      </div>

      {/* Remember me */}
      <label className="flex cursor-pointer items-center gap-2.5 text-sm text-white/60 select-none">
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-white/20 bg-white/7 accent-violet-500"
          {...register("rememberMe")}
        />
        Remember me for 7 days
      </label>

      {/* Submit */}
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
            <LogIn size={16} />
          )
        }
      >
        {isLoading ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LoginPage() {
  return (
    <div className="w-full max-w-md">
      {/* Brand */}
      <div className="mb-8 flex flex-col items-center gap-3 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 shadow-glow">
          <Zap size={24} className="text-white" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Welcome back
          </h1>
          <p className="mt-1 text-sm text-white/50">
            Sign in to your NutriWallet account
          </p>
        </div>
      </div>

      {/* Card */}
      <GlassCard className="p-6">
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </GlassCard>

      {/* Footer link */}
      <p className="mt-6 text-center text-sm text-white/50">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-medium text-violet-400 hover:text-violet-300 transition-colors"
        >
          Create one for free
        </Link>
      </p>
    </div>
  );
}
