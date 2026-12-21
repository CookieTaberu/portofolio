import React from "react";
import Link from "next/link";
import { IconArrowLeft } from "@/components/jp/ui";

export interface ToolPageHeaderProps {
  eyebrow: string;
  japaneseLabel?: string;
  title: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  actions?: React.ReactNode;
}

export function ToolPageHeader({
  eyebrow,
  japaneseLabel,
  title,
  description,
  backHref,
  backLabel = "Back",
  actions,
}: ToolPageHeaderProps) {
  return (
    <header
      className="mb-6 flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-end sm:justify-between"
      style={{ borderColor: "var(--jp-border)" }}
    >
      <div className="min-w-0 space-y-1.5">
        {backHref && (
          <Link
            href={backHref}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium transition-colors hover:underline"
            style={{ color: "var(--jp-text-muted)" }}
          >
            <IconArrowLeft className="h-3.5 w-3.5" />
            {backLabel}
          </Link>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em]"
            style={{ color: "var(--jp-accent)" }}
          >
            {eyebrow}
          </span>
          {japaneseLabel && (
            <span
              className="jp-font-mincho text-xs"
              style={{ color: "var(--jp-text-subtle)" }}
              lang="ja"
            >
              {japaneseLabel}
            </span>
          )}
        </div>
        <h1
          className="text-2xl font-semibold tracking-tight sm:text-[28px] leading-tight"
          style={{ color: "var(--jp-text)" }}
        >
          {title}
        </h1>
        {description && (
          <p
            className="max-w-2xl text-sm leading-relaxed"
            style={{ color: "var(--jp-text-muted)" }}
          >
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </header>
  );
}
