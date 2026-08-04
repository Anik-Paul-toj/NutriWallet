"use client";

/**
 * components/app-shell.tsx
 *
 * Production-ready application shell for NutriWallet Nutrition OS.
 * Features:
 *   - No global top navbar (recovers 100% vertical space)
 *   - Fixed collapsible desktop sidebar with independent content scrolling
 *   - Top-left floating menu button + Glassmorphism slide-out drawer on mobile
 *   - Global Floating Quick Action Button (+) opening AddMealModal from any screen
 *   - Offline indicator & PWA installation prompts
 */

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Menu, X, Plus, LayoutDashboard, Salad, TrendingUp, Target, UserRound, Settings,
  LogOut, Flame, ShieldAlert, CreditCard, Sparkles,
} from "lucide-react";

import { Sidebar } from "@/components/sidebar";
import { Modal } from "@/components/modal";
import { Drawer } from "@/components/drawer";
import { AddMealModal } from "@/features/meals/add-meal-modal";
import { OfflineIndicator } from "@/components/offline-indicator";
import { InstallPrompt } from "@/components/install-prompt";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useAuthStore } from "@/store/use-auth-store";
import { useMealStore, selectTodayMeals } from "@/store/use-meal-store";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

const mobileNavItems = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Meals",     href: "/meals",     icon: Salad },
  { label: "Progress",  href: "/progress",  icon: TrendingUp },
  { label: "Goals",     href: "/goals",     icon: Target },
  { label: "Profile",   href: "/profile",   icon: UserRound },
  { label: "Settings",  href: "/settings",  icon: Settings },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [fabAddMealOpen, setFabAddMealOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 1024px)");

  const user = useAuthStore((s) => s.user);
  const { logout } = useAuth();

  // Live summary values for mobile drawer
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
    <div className="flex h-screen w-screen overflow-hidden bg-[#0a0a12] text-white">
      <OfflineIndicator />

      {/* ── Desktop Collapsible Sidebar ── */}
      <Sidebar />

      {/* ── Mobile Floating Top-Left Menu Button ── */}
      <div className="fixed top-4 left-4 z-40 lg:hidden">
        <motion.button
          whileTap={{ scale: 0.9 }}
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#12121c]/80 text-white backdrop-blur-xl shadow-glow transition hover:bg-white/20"
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </motion.button>
      </div>

      {/* ── Mobile Slide-Out Drawer ── */}
      <AnimatePresence>
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-md"
            />

            {/* Slide-Out Navigation Sheet */}
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="relative z-10 flex h-full w-[85vw] max-w-sm flex-col border-r border-white/15 bg-[#0e0e1a]/95 p-5 backdrop-blur-2xl shadow-2xl"
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex flex-col">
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
                </div>

                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="rounded-full border border-white/10 p-2 text-white/70 transition hover:bg-white/10"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Live Sticky Today Summary Widget */}
              <div className="my-4 rounded-2xl border border-white/10 bg-white/5 p-3 space-y-2 backdrop-blur-md">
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

              {/* Mobile Navigation Links */}
              <nav className="flex-1 overflow-y-auto space-y-1.5 custom-scrollbar">
                {mobileNavItems.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileDrawerOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-2xl px-4 py-3.5 text-sm font-medium transition-all",
                        active
                          ? "bg-gradient-to-r from-violet-600/30 to-cyan-500/20 text-white shadow-glow border border-white/10 font-semibold"
                          : "text-white/70 hover:bg-white/8 hover:text-white",
                      )}
                    >
                      <Icon className={cn("h-5 w-5 shrink-0", active ? "text-cyan-300" : "text-white/60")} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>

              {/* Mobile Profile & Logout */}
              <div className="border-t border-white/10 pt-4 mt-auto">
                <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-violet-500 to-cyan-400 font-bold text-white shadow-glow">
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
                    <LogOut size={16} />
                  </button>
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* ── Main Scrollable Content Area ── */}
      <main className="flex-1 h-screen overflow-y-auto custom-scrollbar pt-14 lg:pt-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="w-full max-w-[1800px] mx-auto min-h-full pb-24 lg:pb-12"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* ── Global Floating Quick Action Button (+) ── */}
      <div className="fixed bottom-6 right-6 z-40">
        <motion.button
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.92 }}
          type="button"
          onClick={() => setFabAddMealOpen(true)}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-tr from-violet-600 via-indigo-500 to-cyan-400 text-white shadow-glow border border-white/20 backdrop-blur-xl transition-all"
          title="Log a Meal"
        >
          <Plus size={26} />
        </motion.button>
      </div>

      {/* Global Add Meal Modal opened from FAB */}
      {isDesktop ? (
        <Modal open={fabAddMealOpen} onClose={() => setFabAddMealOpen(false)} title="Log a Meal">
          <AddMealModal onClose={() => setFabAddMealOpen(false)} />
        </Modal>
      ) : (
        <Drawer open={fabAddMealOpen} onClose={() => setFabAddMealOpen(false)} title="Log a Meal">
          <AddMealModal onClose={() => setFabAddMealOpen(false)} />
        </Drawer>
      )}

      <InstallPrompt />
    </div>
  );
}
