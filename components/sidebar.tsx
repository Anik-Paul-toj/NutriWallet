"use client";

/**
 * components/sidebar.tsx
 *
 * Premium Collapsible Sidebar for NutriWallet Nutrition OS.
 * Features:
 *   - Expanded (280px) & Collapsed (80px) states with smooth Framer Motion spring width transition
 *   - Live Sticky Today Summary Widget (Calories, Protein, Budget) updating in real-time
 *   - Active link gradient glow + left accent indicator
 *   - Premium User Profile card with quick logout
 */

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, Salad, TrendingUp, Target, UserRound, Settings,
  ChevronLeft, ChevronRight, LogOut, Flame, ShieldAlert, CreditCard, Sparkles,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/use-auth-store";
import { useMealStore, selectTodayMeals } from "@/store/use-meal-store";
import { useAuth } from "@/hooks/use-auth";

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Meals",     href: "/meals",     icon: Salad },
  { label: "Progress",  href: "/progress",  icon: TrendingUp },
  { label: "Goals",     href: "/goals",     icon: Target },
  { label: "Profile",   href: "/profile",   icon: UserRound },
  { label: "Settings",  href: "/settings",  icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const user = useAuthStore((s) => s.user);
  const { logout } = useAuth();

  // Live summary values from Zustand store
  const todayMeals = useMealStore(selectTodayMeals);
  const dailyGoals = user?.dailyGoals ?? { calories: 2400, protein: 130, carbs: 250, fat: 65, fiber: 25, water: 2500 };
  const dailyBudget = user?.dailyBudget ?? 200;

  const totals = todayMeals.reduce(
    (acc, m) => ({
      calories: acc.calories + m.calculated.calories,
      protein:  acc.protein  + m.calculated.protein,
      cost:     acc.cost     + m.pricePaid,
    }),
    { calories: 0, protein: 0, cost: 0 },
  );

  return (
    <motion.aside
      animate={{ width: collapsed ? 80 : 280 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="relative hidden h-screen shrink-0 flex-col border-r border-white/10 bg-[#0c0c16]/95 backdrop-blur-2xl lg:flex z-30 overflow-hidden"
    >
      {/* ── Top Logo & Header ── */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-white/10 shrink-0">
        {!collapsed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col min-w-0"
          >
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 to-cyan-400 font-display text-sm font-bold text-white shadow-glow">
                N
              </span>
              <span className="font-display text-lg font-bold tracking-tight text-white">
                NutriWallet
              </span>
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-white/40">
              Nutrition OS
            </span>
          </motion.div>
        )}

        {collapsed && (
          <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 to-cyan-400 font-display text-sm font-bold text-white shadow-glow">
            N
          </div>
        )}

        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/60 transition hover:bg-white/15 hover:text-white"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>

      {/* ── Live Sticky Today Summary Widget ── */}
      {!collapsed && (
        <div className="mx-3 mt-3 rounded-2xl border border-white/10 bg-white/5 p-3 space-y-2 shrink-0 backdrop-blur-md">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.2em] font-semibold text-white/50">
            <span>Today Summary</span>
            <Sparkles size={11} className="text-cyan-400 animate-pulse" />
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-center">
            <div className="rounded-xl bg-white/5 p-1.5 border border-white/5">
              <div className="flex items-center justify-center gap-1 text-[10px] text-amber-300">
                <Flame size={10} /> Cal
              </div>
              <div className="text-xs font-bold text-white mt-0.5">
                {Math.round(totals.calories)}
              </div>
              <div className="text-[9px] text-white/40">/{dailyGoals.calories}</div>
            </div>

            <div className="rounded-xl bg-white/5 p-1.5 border border-white/5">
              <div className="flex items-center justify-center gap-1 text-[10px] text-emerald-300">
                <ShieldAlert size={10} /> Pro
              </div>
              <div className="text-xs font-bold text-white mt-0.5">
                {totals.protein.toFixed(0)}g
              </div>
              <div className="text-[9px] text-white/40">/{dailyGoals.protein}g</div>
            </div>

            <div className="rounded-xl bg-white/5 p-1.5 border border-white/5">
              <div className="flex items-center justify-center gap-1 text-[10px] text-amber-300">
                <CreditCard size={10} /> Cost
              </div>
              <div className="text-xs font-bold text-white mt-0.5">
                ₹{Math.round(totals.cost)}
              </div>
              <div className="text-[9px] text-white/40">/₹{dailyBudget}</div>
            </div>
          </div>
        </div>
      )}

      {/* ── Navigation Links ── */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1.5 custom-scrollbar">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium transition-all",
                active
                  ? "bg-gradient-to-r from-violet-600/30 to-cyan-500/20 text-white shadow-glow border border-white/10"
                  : "text-white/60 hover:bg-white/8 hover:text-white",
              )}
            >
              {/* Left Accent Bar on Active */}
              {active && (
                <motion.div
                  layoutId="activeNavIndicator"
                  className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-violet-400 to-cyan-400"
                />
              )}

              <Icon className={cn("h-5 w-5 shrink-0 transition-transform group-hover:scale-110", active ? "text-cyan-300" : "text-white/60")} />

              {!collapsed && (
                <span className="truncate">{item.label}</span>
              )}

              {/* Tooltip on Collapsed Hover */}
              {collapsed && (
                <div className="pointer-events-none absolute left-full ml-3 rounded-xl border border-white/15 bg-[#161626] px-3 py-1.5 text-xs font-semibold text-white shadow-2xl opacity-0 transition-opacity group-hover:opacity-100 whitespace-nowrap z-50">
                  {item.label}
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* ── Bottom Profile Card & Logout ── */}
      <div className="border-t border-white/10 p-3 shrink-0">
        {!collapsed ? (
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-violet-500 to-cyan-400 text-sm font-bold text-white shadow-glow">
                {user?.name?.[0]?.toUpperCase() ?? "U"}
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-white">
                  {user?.name ?? "User"}
                </div>
                <div className="truncate text-[10px] text-white/45">
                  {user?.email ?? "user@nutriwallet.app"}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={logout}
              className="rounded-full p-2 text-white/50 transition hover:bg-rose-500/20 hover:text-rose-300"
              title="Logout"
            >
              <LogOut size={15} />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-tr from-violet-500 to-cyan-400 text-sm font-bold text-white shadow-glow">
              {user?.name?.[0]?.toUpperCase() ?? "U"}
            </div>
            <button
              type="button"
              onClick={logout}
              className="rounded-full p-2 text-white/50 transition hover:bg-rose-500/20 hover:text-rose-300"
              title="Logout"
            >
              <LogOut size={15} />
            </button>
          </div>
        )}
      </div>
    </motion.aside>
  );
}
