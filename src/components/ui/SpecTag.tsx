import type React from "react";

export interface SpecTagProps {
  tone?: "default" | "sea" | "amber" | "enoden";
  children: React.ReactNode;
  className?: string;
}

const toneClasses: Record<NonNullable<SpecTagProps["tone"]>, string> = {
  default: "border-line bg-surface text-muted",
  sea: "border-sea/30 bg-sea-soft text-sea",
  amber: "border-amber/30 bg-amber-soft text-amber",
  enoden: "border-enoden/35 bg-enoden-soft text-enoden",
};

export function SpecTag({
  tone = "default",
  children,
  className,
}: SpecTagProps) {
  const classes = [
    "inline-flex items-center rounded-sm border px-2 py-0.5 font-mono text-[11px] leading-tight tracking-[0.02em]",
    toneClasses[tone],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return <span className={classes}>{children}</span>;
}
