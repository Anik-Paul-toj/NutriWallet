"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Salad, Settings, Target, TrendingUp, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/dashboard", label: "Home",     icon: LayoutDashboard },
  { href: "/meals",     label: "Meals",    icon: Salad },
  { href: "/progress",  label: "Progress", icon: TrendingUp },
  { href: "/goals",     label: "Goals",    icon: Target },
  { href: "/profile",   label: "Profile",  icon: UserRound },
];

export function BottomNavigation() {
  const pathname = usePathname();

  return (
    <nav className="safe-area-bottom fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#080812f0] backdrop-blur-2xl lg:hidden">
      <div className="grid grid-cols-5 gap-1 px-2 py-2">
        {items.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className={cn("flex flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[11px] font-medium transition", active ? "text-white" : "text-white/55") }>
              <span className={cn("flex h-10 w-10 items-center justify-center rounded-full transition", active ? "bg-gradient-to-r from-violet-500 to-cyan-400 text-white shadow-glow" : "bg-white/5 text-white/70")}>
                <Icon className="h-4 w-4" />
              </span>
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
