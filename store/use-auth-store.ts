/**
 * store/use-auth-store.ts
 *
 * Zustand store for client-side auth state.
 * Hydrated from /api/auth/session on app load via SessionProvider.
 */

"use client";

import { create } from "zustand";
import type { PublicUser } from "@/types/auth";

// ─── Types ────────────────────────────────────────────────────────────────────

type AuthStatus = "idle" | "loading" | "authenticated" | "unauthenticated";

interface AuthState {
  user: PublicUser | null;
  status: AuthStatus;
  // Setters
  setUser: (user: PublicUser | null) => void;
  setStatus: (status: AuthStatus) => void;
  // Actions
  login: (user: PublicUser) => void;
  logout: () => void;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  status: "idle",

  setUser: (user) => set({ user }),
  setStatus: (status) => set({ status }),

  login: (user) => set({ user, status: "authenticated" }),

  logout: () => set({ user: null, status: "unauthenticated" }),
}));

// ─── Selectors ────────────────────────────────────────────────────────────────

/** Returns true only when the user is confirmed authenticated. */
export const selectIsAuthenticated = (state: AuthState) =>
  state.status === "authenticated" && state.user !== null;

/** Returns true while the initial session check is in progress. */
export const selectIsLoading = (state: AuthState) =>
  state.status === "idle" || state.status === "loading";
