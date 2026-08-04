"use client";

import type { ReactNode } from "react";
import { Header } from "@/components/header";
import { Sidebar } from "@/components/sidebar";
import { BottomNavigation } from "@/components/bottom-navigation";
import { InstallPrompt } from "@/components/install-prompt";
import { OfflineIndicator } from "@/components/offline-indicator";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <OfflineIndicator />
      <div className="mx-auto flex min-h-[calc(100vh-72px)] max-w-[1800px]">
        <Sidebar />
        <main className="flex-1 pb-28 lg:pb-8">
          {children}
        </main>
      </div>
      <BottomNavigation />
      <InstallPrompt />
    </div>
  );
}
