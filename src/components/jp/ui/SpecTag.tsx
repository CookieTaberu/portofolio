import React from "react";

export type SpecTagTone =
  | "default"
  | "mygo"
  | "rose"
  | "kanji"
  | "vocab"
  | "grammar"
  | "reading"
  | "mastery";

export interface SpecTagProps {
  tone?: SpecTagTone;
  children: React.ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<SpecTagTone, string> = {
  default: "border-line bg-surface text-muted",
  mygo: "border-mygo/30 bg-mygo-soft text-mygo",
  rose: "border-rose/30 bg-rose-soft text-rose",
  kanji: "border-kanji/35 bg-kanji/10 text-kanji",
  vocab: "border-vocab/35 bg-vocab/10 text-vocab",
  grammar: "border-grammar/35 bg-grammar/10 text-grammar",
  reading: "border-reading/35 bg-reading/10 text-reading",
  mastery: "border-mastery/35 bg-mastery/10 text-mastery",
};

export function SpecTag({
  tone = "default",
  children,
  className = "",
}: SpecTagProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-[3px] border px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.06em] whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
