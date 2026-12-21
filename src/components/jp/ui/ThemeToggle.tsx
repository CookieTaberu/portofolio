"use client";

import React from "react";

export interface ThemeToggleProps {
  className?: string;
}

type ThemeMode = "day" | "night";

export function ThemeToggle({ className = "" }: ThemeToggleProps) {
  const [theme, setTheme] = React.useState<ThemeMode>("day");
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    const current = document.documentElement.dataset.theme;
    setTheme(current === "night" ? "night" : "day");
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    const next: ThemeMode = theme === "day" ? "night" : "day";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("jp_study_theme", next);
    } catch {
      // Ignore storage access errors in restricted browsing modes
    }
  };

  const isNight = mounted && theme === "night";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={isNight}
      aria-label={isNight ? "Switch to RiNG Rehearsal daylight theme" : "Switch to Live House RiNG night theme"}
      className={`inline-flex items-center gap-1.5 rounded-[4px] border border-line bg-card px-2.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-ink whitespace-nowrap transition-colors duration-150 hover:border-mygo hover:text-mygo cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mygo min-h-[34px] ${className}`}
    >
      <span
        className={`inline-block h-2 w-2 rounded-full transition-colors ${
          isNight ? "bg-rose" : "bg-mygo"
        }`}
        aria-hidden="true"
      />
      <span className="hidden sm:inline">{isNight ? "NIGHT" : "REHEARSAL"}</span>
      <span className="sm:hidden">{isNight ? "NGT" : "DAY"}</span>
    </button>
  );
}
