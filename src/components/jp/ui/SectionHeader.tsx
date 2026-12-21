import React from "react";
import type { SpecTagTone } from "./SpecTag";

export interface SectionHeaderProps {
  index: string;
  eyebrow: string;
  jpSubtitle?: string;
  title: string;
  subtitle?: string;
  accent?: Exclude<SpecTagTone, "default">;
  className?: string;
  id?: string;
}

const ACCENT_TEXT: Record<Exclude<SpecTagTone, "default">, string> = {
  mygo: "text-mygo",
  rose: "text-rose",
  kanji: "text-kanji",
  vocab: "text-vocab",
  grammar: "text-grammar",
  reading: "text-reading",
  mastery: "text-mastery",
};

export function SectionHeader({
  index,
  eyebrow,
  jpSubtitle,
  title,
  subtitle,
  accent = "mygo",
  className = "",
  id,
}: SectionHeaderProps) {
  return (
    <header id={id} className={`w-full ${className}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] tracking-[0.08em] uppercase text-subtle">
        <span className={`font-semibold ${ACCENT_TEXT[accent]}`} aria-hidden="true">
          +
        </span>
        <span className="text-ink font-medium">{index}</span>
        <span className="text-line" aria-hidden="true">
          /
        </span>
        <span className={ACCENT_TEXT[accent]}>{eyebrow}</span>
        {jpSubtitle ? (
          <span className="font-jp text-[12px] tracking-[0.04em] text-muted normal-case" lang="ja">
            {jpSubtitle}
          </span>
        ) : null}
        <span className="hidden sm:block h-px flex-1 bg-line ml-2" aria-hidden="true" />
      </div>
      <div className="mt-3 flex flex-col gap-1.5 sm:flex-row sm:items-end sm:justify-between">
        <h2 className="font-serif text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-ink">
          {title}
        </h2>
        {subtitle ? (
          <p className="max-w-xl text-sm text-muted leading-relaxed">
            {subtitle}
          </p>
        ) : null}
      </div>
    </header>
  );
}
