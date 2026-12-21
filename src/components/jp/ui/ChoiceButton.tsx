"use client";

import React from "react";
import { RubyText, stripRuby } from "./RubyText";

export type ChoiceState = "idle" | "selected" | "correct" | "wrong" | "revealed";

export interface ChoiceButtonProps {
  state: ChoiceState;
  label: string;
  text: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
}

const STATE_CLASSES: Record<ChoiceState, string> = {
  idle: "border-line bg-card text-ink hover:border-mygo hover:bg-mygo-soft/40",
  selected: "border-mygo bg-mygo-soft text-ink",
  correct: "border-mastery bg-mastery/12 text-ink",
  wrong: "border-rose bg-rose-soft text-ink",
  revealed: "border-mastery/70 bg-mastery/8 text-ink",
};

const BADGE_CLASSES: Record<ChoiceState, string> = {
  idle: "border-line bg-surface text-muted",
  selected: "border-mygo bg-mygo text-paper",
  correct: "border-mastery bg-mastery text-paper",
  wrong: "border-rose bg-rose text-paper",
  revealed: "border-mastery bg-mastery/15 text-mastery",
};

export function ChoiceButton({
  state,
  label,
  text,
  onClick,
  disabled = false,
  className = "",
}: ChoiceButtonProps) {
  const plainText = stripRuby(text);
  const stateSuffix =
    state === "correct"
      ? " (correct)"
      : state === "wrong"
      ? " (incorrect)"
      : state === "revealed"
      ? " (correct answer)"
      : "";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={state === "selected" || state === "correct" || state === "wrong"}
      aria-label={`${label}. ${plainText}${stateSuffix}`}
      className={`group flex w-full items-center gap-3 rounded-[4px] border px-3.5 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mygo ${
        disabled ? "cursor-default" : "cursor-pointer"
      } ${STATE_CLASSES[state]} ${className}`}
    >
      <span
        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[3px] border font-mono text-xs font-semibold leading-none transition-colors ${BADGE_CLASSES[state]}`}
        aria-hidden="true"
      >
        {state === "correct" || state === "revealed"
          ? "✓"
          : state === "wrong"
          ? "×"
          : label}
      </span>
      <span className="min-w-0 flex-1 text-sm sm:text-[15px] leading-[1.9] break-words">
        <RubyText text={text} />
      </span>
    </button>
  );
}
