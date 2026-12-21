import React from "react";

export interface JpProgressBarProps {
  /** Primary mastered percentage (0–100). */
  masteredPct?: number;
  /** Completed / introduced percentage (0–100), rendered behind mastered. */
  completedPct?: number;
  /** Optional dataset coverage percentage (0–100), rendered faintly behind completed. */
  coveragePct?: number;
  /** Single-value shorthand (mapped to masteredPct when provided alone). */
  value?: number;
  /** Optional accent CSS color for the mastered segment. */
  accentColor?: string;
  label?: string;
  showLegend?: boolean;
  size?: "xs" | "sm";
  className?: string;
}

function clampPct(n?: number): number {
  if (typeof n !== "number" || !Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, n));
}

/**
 * Thin, understated horizontal progress bar that keeps dataset coverage,
 * lesson completion, and long-term mastery visually distinct.
 */
export function JpProgressBar({
  masteredPct,
  completedPct,
  coveragePct,
  value,
  accentColor = "var(--jp-success)",
  label,
  showLegend = false,
  size = "xs",
  className = "",
}: JpProgressBarProps) {
  const mastered = clampPct(masteredPct ?? value);
  const completed = Math.max(mastered, clampPct(completedPct));
  const coverage = Math.max(completed, clampPct(coveragePct));
  const heightClass = size === "xs" ? "h-1.5" : "h-2";

  return (
    <div className={`w-full ${className}`}>
      {label && (
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span style={{ color: "var(--jp-text-muted)" }}>{label}</span>
          <span className="font-mono tabular-nums" style={{ color: "var(--jp-text)" }}>
            {Math.round(mastered)}%
          </span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={Math.round(mastered)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? "Mastery progress"}
        className={`relative w-full overflow-hidden rounded-full ${heightClass}`}
        style={{ backgroundColor: "color-mix(in srgb, var(--jp-text-subtle) 18%, transparent)" }}
      >
        {coverage > 0 && coveragePct !== undefined && (
          <div
            className="absolute inset-y-0 left-0 rounded-full transition-all duration-300"
            style={{
              width: `${coverage}%`,
              backgroundColor: "color-mix(in srgb, var(--jp-text-subtle) 38%, transparent)",
            }}
          />
        )}
        {completed > 0 && completedPct !== undefined && (
          <div
            className="absolute inset-y-0 left-0 rounded-full transition-all duration-300"
            style={{
              width: `${completed}%`,
              backgroundColor: "color-mix(in srgb, var(--jp-blue-hi) 48%, transparent)",
            }}
          />
        )}
        {mastered > 0 && (
          <div
            className="absolute inset-y-0 left-0 rounded-full transition-all duration-300"
            style={{
              width: `${mastered}%`,
              backgroundColor: accentColor,
            }}
          />
        )}
      </div>
      {showLegend && (
        <div
          className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]"
          style={{ color: "var(--jp-text-subtle)" }}
        >
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accentColor }} />
            Mastered <span className="font-mono tabular-nums">{Math.round(mastered)}%</span>
          </span>
          {completedPct !== undefined && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: "color-mix(in srgb, var(--jp-blue-hi) 58%, transparent)" }}
              />
              Started <span className="font-mono tabular-nums">{Math.round(completed)}%</span>
            </span>
          )}
          {coveragePct !== undefined && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: "color-mix(in srgb, var(--jp-text-subtle) 55%, transparent)" }}
              />
              Dataset <span className="font-mono tabular-nums">{Math.round(coverage)}%</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}
