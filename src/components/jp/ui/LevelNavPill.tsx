import React from "react";
import Link from "next/link";

export type LevelNavAccent = "mygo" | "rose" | "grammar" | "reading" | "vocab";

export interface LevelNavPillProps {
  href: string;
  label: string;
  sublabel?: string;
  active?: boolean;
  comingSoon?: boolean;
  accent?: LevelNavAccent;
  className?: string;
}

const ACTIVE_ACCENT: Record<LevelNavAccent, string> = {
  mygo: "border-mygo bg-mygo-soft text-mygo",
  rose: "border-rose bg-rose-soft text-rose",
  grammar: "border-grammar bg-grammar/10 text-grammar",
  reading: "border-reading bg-reading/10 text-reading",
  vocab: "border-vocab bg-vocab/10 text-vocab",
};

export function LevelNavPill({
  href,
  label,
  sublabel,
  active = false,
  comingSoon = false,
  accent = "mygo",
  className = "",
}: LevelNavPillProps) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex items-center gap-1.5 rounded-[4px] border px-3 py-1.5 font-mono text-xs font-medium tracking-[0.04em] whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mygo ${
        active
          ? ACTIVE_ACCENT[accent]
          : comingSoon
          ? "border-transparent bg-transparent text-subtle hover:border-line hover:bg-surface hover:text-muted"
          : "border-transparent bg-transparent text-ink hover:border-line hover:bg-surface"
      } ${className}`}
    >
      <span className="font-semibold">{label}</span>
      {sublabel ? (
        <span className="font-jp text-[11px] font-normal opacity-75" lang="ja">
          {sublabel}
        </span>
      ) : null}
      {comingSoon ? (
        <span
          className="inline-flex h-1.5 w-1.5 rounded-full bg-subtle/60"
          title="Planned stage"
          aria-hidden="true"
        />
      ) : active ? (
        <span
          className="inline-flex h-1.5 w-1.5 rounded-full bg-current"
          aria-hidden="true"
        />
      ) : null}
    </Link>
  );
}
