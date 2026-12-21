"use client";

import React from "react";
import { useStudySettings } from "@/context/StudySettingsContext";

export interface FuriganaToggleProps {
  className?: string;
}

export function FuriganaToggle({ className = "" }: FuriganaToggleProps) {
  const { showFurigana, toggleFurigana } = useStudySettings();

  return (
    <button
      type="button"
      onClick={toggleFurigana}
      aria-pressed={showFurigana}
      aria-label={`Toggle furigana readings (currently ${showFurigana ? "ON" : "OFF"})`}
      className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mygo min-h-[34px] ${
        showFurigana
          ? "border-mygo bg-mygo-soft text-mygo"
          : "border-line bg-card text-muted hover:border-mygo hover:text-ink"
      } ${className}`}
    >
      <span className="font-jp text-[12px] leading-none" lang="ja">
        振り仮名
      </span>
      <span
        className={`rounded-[2px] px-1 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] leading-none ${
          showFurigana ? "bg-mygo text-paper" : "bg-surface text-subtle"
        }`}
      >
        {showFurigana ? "ON" : "OFF"}
      </span>
    </button>
  );
}
