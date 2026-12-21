import React from "react";

export interface JpEmptyStateProps {
  /** Subtle focal glyph or Japanese character (rendered in Shippori Mincho). */
  glyph?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function JpEmptyState({
  glyph = "余白",
  title,
  description,
  action,
  className = "",
}: JpEmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-[8px] border border-dashed px-6 py-12 text-center ${className}`}
      style={{
        borderColor: "var(--jp-border)",
        backgroundColor: "color-mix(in srgb, var(--jp-surface) 45%, transparent)",
      }}
    >
      <div
        className="jp-font-mincho mb-3 text-2xl tracking-[0.2em] select-none"
        style={{ color: "var(--jp-text-subtle)", opacity: 0.65 }}
        lang="ja"
        aria-hidden="true"
      >
        {glyph}
      </div>
      <h3 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
        {title}
      </h3>
      {description && (
        <p
          className="mt-1.5 max-w-md text-xs leading-relaxed"
          style={{ color: "var(--jp-text-muted)" }}
        >
          {description}
        </p>
      )}
      {action && <div className="mt-5 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  );
}
