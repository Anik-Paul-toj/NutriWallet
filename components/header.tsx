"use client";

import Link from "next/link";
import { Menu, Search } from "lucide-react";
import { SearchBar } from "@/components/search-bar";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/button";
import { useUiStore } from "@/store/use-ui-store";

export function Header() {
  const setSidebarOpen = useUiStore((state) => state.setSidebarOpen);

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#07070bf0] backdrop-blur-2xl safe-area-top">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-4 md:px-6 lg:px-8">
        <Button variant="secondary" size="sm" className="md:hidden" onClick={() => setSidebarOpen(true)} leadingIcon={<Menu className="h-4 w-4" />}>
          Menu
        </Button>
        <Link href="/dashboard" className="font-display text-xl font-semibold tracking-tight text-white md:text-2xl">NutriWallet</Link>
        <div className="hidden flex-1 md:block">
          <SearchBar placeholder="Search meals, goals, insights" />
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="secondary" size="sm" className="hidden lg:inline-flex" leadingIcon={<Search className="h-4 w-4" />}>
            Search
          </Button>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
