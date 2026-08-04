"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useAuthStore } from "@/store/use-auth-store";
import type { PublicUser } from "@/types/auth";

interface SessionProviderProps {
  children: ReactNode;
}

export function SessionProvider({ children }: SessionProviderProps) {
  const { login, logout, setStatus } = useAuthStore();
  // Guard: only run the session fetch once, even in React Strict Mode
  // (which mounts → unmounts → remounts in development).
  const fetched = useRef(false);

  useEffect(() => {
    if (fetched.current) return;
    fetched.current = true;

    setStatus("loading");

    fetch("/api/auth/session", { credentials: "include" })
      .then(async (res) => {
        if (res.ok) {
          const data = (await res.json()) as { success: true; user: PublicUser };
          login(data.user);
        } else {
          // 401 = not logged in — this is expected, not an error.
          logout();
        }
      })
      .catch(() => {
        // Network failure — treat as unauthenticated.
        logout();
      });
  // Intentionally empty deps — run once on mount only.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <>{children}</>;
}
