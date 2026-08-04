"use client";

import { MoonStar, SunMedium } from "lucide-react";
import { Button } from "@/components/button";
import { useTheme } from "@/providers/theme-provider";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <Button variant="secondary" size="sm" onClick={toggleTheme} leadingIcon={theme === "dark" ? <SunMedium className="h-4 w-4" /> : <MoonStar className="h-4 w-4" />}>
      {theme === "dark" ? "Light" : "Dark"}
    </Button>
  );
}
