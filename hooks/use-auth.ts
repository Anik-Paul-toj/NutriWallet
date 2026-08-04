"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/store/use-auth-store";
import type { AuthSuccessResponse, AuthErrorResponse } from "@/types/auth";
import type { LoginSchema, RegisterSchema } from "@/lib/validations/auth";

interface UseAuthReturn {
  isLoading: boolean;
  error: string | null;
  fieldErrors: Record<string, string[]>;
  register: (data: RegisterSchema) => Promise<void>;
  login: (data: LoginSchema) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export function useAuth(): UseAuthReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const { login: storeLogin, logout: storeLogout } = useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();

  function clearError() {
    setError(null);
    setFieldErrors({});
  }

  /** After a successful auth response, decide where to send the user. */
  function redirectAfterAuth(user: AuthSuccessResponse["user"]) {
    if (!user.isOnboardingCompleted) {
      router.push("/onboarding");
    } else {
      const from = searchParams.get("from") ?? "/dashboard";
      router.push(from);
    }
    router.refresh();
  }

  // ── Register ──────────────────────────────────────────────────────────────

  async function register(data: RegisterSchema): Promise<void> {
    setIsLoading(true);
    clearError();
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });

      const json = (await res.json()) as AuthSuccessResponse | AuthErrorResponse;

      if (!json.success) {
        const err = json as AuthErrorResponse;
        setError(err.message);
        if (err.errors) setFieldErrors(err.errors);
        return;
      }

      const success = json as AuthSuccessResponse;
      storeLogin(success.user);
      redirectAfterAuth(success.user);
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  }

  // ── Login ─────────────────────────────────────────────────────────────────

  async function login(data: LoginSchema): Promise<void> {
    setIsLoading(true);
    clearError();
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(data),
      });

      const json = (await res.json()) as AuthSuccessResponse | AuthErrorResponse;

      if (!json.success) {
        const err = json as AuthErrorResponse;
        setError(err.message);
        if (err.errors) setFieldErrors(err.errors);
        return;
      }

      const success = json as AuthSuccessResponse;
      storeLogin(success.user);
      redirectAfterAuth(success.user);
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  }

  // ── Logout ────────────────────────────────────────────────────────────────

  async function logout(): Promise<void> {
    setIsLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    } finally {
      storeLogout();
      setIsLoading(false);
      router.push("/login");
      router.refresh();
    }
  }

  return { isLoading, error, fieldErrors, register, login, logout, clearError };
}
