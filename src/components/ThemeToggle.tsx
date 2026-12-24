"use client";

import React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export function ThemeToggle() {
  const { theme, mounted, toggleTheme } = useTheme();
  const isDark = mounted && theme === "dark";

  return (
    <button
      id="theme-toggle"
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
      title={isDark ? "Light mode" : "Dark mode"}
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#EDE0CE] bg-[#FFFFFF] text-[#555555] transition-colors hover:border-[#D5D1C7] hover:text-[#222222] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#222222]/20 dark:border-[#332920] dark:bg-[#1E1813] dark:text-[#A9A69E] dark:hover:border-[#45423A] dark:hover:text-[#F5F4F0] dark:focus-visible:ring-[#D98A42]/40"
    >
      {mounted ? (
        isDark ? (
          <Sun className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
        ) : (
          <Moon className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
        )
      ) : (
        <span className="h-4 w-4" aria-hidden="true" />
      )}
    </button>
  );
}
