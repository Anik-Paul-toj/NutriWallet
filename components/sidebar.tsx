"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Salad, Settings, Target, TrendingUp, UserRound, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { navigationItems } from "@/lib/mock-data";
import { useUiStore } from "@/store/use-ui-store";

const iconMap = {
  "layout-dashboard": LayoutDashboard,
  salad: Salad,
  "trending-up": TrendingUp,
  target: Target,
  "user-round": UserRound,
  settings: Settings,
};

export function Sidebar() {
  const pathname = usePathname();
  const sidebarOpen = useUiStore((state) => state.sidebarOpen);
  const setSidebarOpen = useUiStore((state) => state.setSidebarOpen);

  return (
    <>
      <aside className="hidden w-72 shrink-0 border-r border-white/10 bg-white/4 px-4 py-6 backdrop-blur-2xl lg:block">
        <div className="rounded-[28px] border border-white/10 bg-white/6 p-4">
          <div className="text-xs uppercase tracking-[0.3em] text-white/45">NutriWallet OS</div>
          <div className="mt-2 font-display text-2xl font-semibold text-white">Budget-aware nutrition</div>
          <p className="mt-2 text-sm leading-6 text-white/65">A premium control surface for eating well without losing budget discipline.</p>
        </div>
        <nav className="mt-6 space-y-1">
          {navigationItems.map((item) => {
            const Icon = iconMap[item.icon as keyof typeof iconMap];
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition",
                  active ? "bg-white/12 text-white shadow-glow" : "text-white/70 hover:bg-white/7 hover:text-white",
                )}
              >
                {Icon && <Icon className="h-4 w-4" />}
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {sidebarOpen ? (
        <div className="fixed inset-0 z-40 bg-black/55 lg:hidden">
          <button aria-label="Close menu" type="button" className="absolute inset-0" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-[84vw] max-w-sm border-r border-white/10 bg-[#090913f2] px-4 py-5 backdrop-blur-2xl">
            <div className="flex items-center justify-between">
              <div className="font-display text-2xl font-semibold text-white">NutriWallet</div>
              <button type="button" onClick={() => setSidebarOpen(false)} className="rounded-full border border-white/10 p-2 text-white/70">
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="mt-6 space-y-1">
              {navigationItems.map((item) => {
                const Icon = iconMap[item.icon as keyof typeof iconMap];
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition",
                      active ? "bg-white/12 text-white" : "text-white/70 hover:bg-white/7 hover:text-white",
                    )}
                  >
                    {Icon && <Icon className="h-4 w-4" />}
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      ) : null}
    </>
  );
}
