"use client";

import React from "react";
import { useStudySettings } from "@/context/StudySettingsContext";
import type { ActiveJlptLevel } from "@/data/jlpt/types";

export interface MasteryButtonProps {
  level: ActiveJlptLevel;
  itemId: string;
  className?: string;
}

export function MasteryButton({
  level,
  itemId,
  className = "",
}: MasteryButtonProps) {
  const { isMastered, toggleMastered } = useStudySettings();
  const cleared = isMastered(level, itemId);

  return (
    <button
      type="button"
      onClick={() => toggleMastered(level, itemId)}
      aria-pressed={cleared}
      aria-label={cleared ? "Mark item as still lost" : "Mark item as cleared"}
      className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mastery min-h-[30px] ${
        cleared
          ? "border-mastery bg-mastery/10 text-mastery hover:bg-mastery/15"
          : "border-line bg-surface/60 text-muted hover:border-mygo hover:text-ink"
      } ${className}`}
    >
      <span
        className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded-[2px] border text-[10px] leading-none ${
          cleared
            ? "border-mastery bg-mastery text-paper"
            : "border-subtle/50 text-transparent"
        }`}
        aria-hidden="true"
      >
        ✓
      </span>
      <span className="font-jp" lang="ja">
        {cleared ? "突破" : "迷子"}
      </span>
      <span className="font-mono text-[10px] uppercase tracking-[0.06em] opacity-80">
        / {cleared ? "Cleared" : "Lost"}
      </span>
    </button>
  );
}
