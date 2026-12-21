"use client";

import { useEffect, useState } from "react";

export interface ThemeToggleProps {
  className?: string;
}

type ThemeMode = "day" | "dusk";

export function ThemeToggle({ className }: ThemeToggleProps) {
  const [theme, setTheme] = useState<ThemeMode>("day");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const attrTheme = document.documentElement.dataset.theme;
    let initial: ThemeMode = attrTheme === "dusk" ? "dusk" : "day";

    if (attrTheme !== "day" && attrTheme !== "dusk") {
      try {
        const stored = localStorage.getItem("theme");
        if (stored === "dusk") {
          initial = "dusk";
        }
      } catch {
        // ignore storage access errors
      }
      document.documentElement.dataset.theme = initial;
    }

    setTheme(initial);
    setMounted(true);
  }, []);

  function toggleTheme() {
    const next: ThemeMode = theme === "day" ? "dusk" : "day";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // ignore storage access errors
    }
  }

  const isDusk = mounted && theme === "dusk";
  const isDay = mounted && theme === "day";

  const classes = [
    "inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-sm border border-line bg-card px-2.5 py-1.5 font-mono text-[11px] uppercase leading-none tracking-[0.12em] text-muted transition-colors duration-150 hover:border-strong hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sea",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        mounted
          ? `Switch to ${isDusk ? "Shonan daylight" : "Enoshima dusk"} theme`
          : "Toggle Shonan daylight and Enoshima dusk theme"
      }
      aria-pressed={mounted ? isDusk : undefined}
      className={classes}
    >
      <span
        className={[
          "h-1.5 w-1.5 shrink-0 rounded-full transition-colors duration-150",
          isDusk
            ? "bg-amber"
            : isDay
              ? "bg-sea"
              : "border border-subtle bg-transparent",
        ].join(" ")}
        aria-hidden="true"
      />
      <span className="inline-flex items-center gap-1">
        <span className={isDay ? "text-ink" : "text-subtle"}>
          <span className="hidden sm:inline">SHONAN </span>DAY
        </span>
        <span className="text-line" aria-hidden="true">
          /
        </span>
        <span className={isDusk ? "text-ink" : "text-subtle"}>DUSK</span>
      </span>
    </button>
  );
}
