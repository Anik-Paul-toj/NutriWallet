"use client";

import React, { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import { CheckCircle2, AlertTriangle, Info, X, XCircle } from "lucide-react";

export type ToastType = "success" | "error" | "info" | "warning";

export interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
  duration?: number;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, "id">) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const duration = toast.duration ?? 4000;

    const newToast: ToastItem = { ...toast, id };
    setToasts((prev) => [...prev.slice(-4), newToast]); // Keep max 5 toasts

    if (duration > 0) {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }
  }, [removeToast]);

  const success = useCallback((message: string, title?: string) => {
    showToast({ type: "success", message, title });
  }, [showToast]);

  const error = useCallback((message: string, title?: string) => {
    showToast({ type: "error", message, title });
  }, [showToast]);

  const info = useCallback((message: string, title?: string) => {
    showToast({ type: "info", message, title });
  }, [showToast]);

  const warning = useCallback((message: string, title?: string) => {
    showToast({ type: "warning", message, title });
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, success, error, info, warning }}>
      {children}
      {/* Toast container */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 max-w-sm w-[min(90vw,380px)] pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl p-4 shadow-xl border backdrop-blur-xl animate-in fade-in slide-in-from-bottom-5 duration-200 ${
              t.type === "success"
                ? "bg-emerald-950/80 border-emerald-500/30 text-emerald-100"
                : t.type === "error"
                ? "bg-rose-950/80 border-rose-500/30 text-rose-100"
                : t.type === "warning"
                ? "bg-amber-950/80 border-amber-500/30 text-amber-100"
                : "bg-purple-950/80 border-purple-500/30 text-purple-100"
            }`}
          >
            <div className="shrink-0 mt-0.5">
              {t.type === "success" ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              ) : t.type === "error" ? (
                <XCircle className="h-5 w-5 text-rose-400" />
              ) : t.type === "warning" ? (
                <AlertTriangle className="h-5 w-5 text-amber-400" />
              ) : (
                <Info className="h-5 w-5 text-purple-400" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              {t.title && <div className="text-xs font-semibold uppercase tracking-wider opacity-80">{t.title}</div>}
              <div className="text-sm font-medium leading-5">{t.message}</div>
            </div>
            <button
              type="button"
              onClick={() => removeToast(t.id)}
              className="shrink-0 rounded-full p-1 opacity-60 hover:opacity-100 hover:bg-white/10 transition"
              aria-label="Close notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    // Fallback safe dummy functions if called outside provider during SSR
    return {
      showToast: () => {},
      success: () => {},
      error: () => {},
      info: () => {},
      warning: () => {},
    };
  }
  return context;
}
