"use client";

import React from "react";
import Link from "next/link";
import type { CourseId } from "@/lib/jp/db/types";
import { useJpPlatform } from "@/context/JpPlatformContext";
import { COURSE_META, COURSE_ORDER } from "@/components/jp/ui/JpBadge";

export interface JourneyCourseStats {
  /** Percentage of mastered targets (0–100). */
  masteredPct?: number;
  /** Percentage of introduced/started targets (0–100). */
  completedPct?: number;
  /** Number of due FSRS reviews for this course. */
  dueCount?: number;
  /** Optional subtitle count (e.g. "84 kanji · 674 words"). */
  caption?: string;
}

export interface JourneyCompassProps {
  orientation?: "horizontal" | "vertical";
  statsByCourse?: Partial<Record<CourseId, JourneyCourseStats>>;
  currentCourse?: CourseId;
  onSelectCourse?: (courseId: CourseId) => void;
  className?: string;
}

/**
 * Editorial compass-line journey connecting Foundations → N5 → N4 → N3 → N2 → N1.
 * Displays current learner position, calm mastery cues, due review counts, and
 * direct jump links without ever hiding earlier course obligations.
 */
export function JourneyCompass({
  orientation = "horizontal",
  statsByCourse,
  currentCourse,
  onSelectCourse,
  className = "",
}: JourneyCompassProps) {
  const { activeCourse, setActiveCourse, jpHref, getDueCount } = useJpPlatform();
  const focusedCourse = currentCourse ?? activeCourse;

  const handleJump = (courseId: CourseId) => {
    setActiveCourse(courseId);
    onSelectCourse?.(courseId);
  };

  if (orientation === "vertical") {
    return (
      <nav aria-label="Japanese learning journey" className={`relative ${className}`}>
        <div
          className="absolute left-[13px] top-4 bottom-4 w-px"
          style={{ backgroundColor: "var(--jp-border)" }}
          aria-hidden="true"
        />
        <ol className="space-y-1">
          {COURSE_ORDER.map((courseId) => {
            const meta = COURSE_META[courseId];
            const stats = statsByCourse?.[courseId];
            const due = stats?.dueCount ?? getDueCount(courseId);
            const mastered = Math.min(100, Math.max(0, Math.round(stats?.masteredPct ?? 0)));
            const isActive = courseId === focusedCourse;

            return (
              <li key={courseId}>
                <Link
                  href={jpHref(meta.href)}
                  onClick={() => handleJump(courseId)}
                  aria-current={isActive ? "step" : undefined}
                  className="group relative flex items-center gap-3 rounded-[6px] px-1 py-2 transition-colors hover:bg-[var(--jp-surface-hover)]"
                >
                  <span
                    className="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[10px] font-semibold transition-colors"
                    style={{
                      borderColor: isActive ? meta.cssVar : "var(--jp-border-strong)",
                      backgroundColor: isActive
                        ? `color-mix(in srgb, ${meta.cssVar} 18%, var(--jp-sidebar))`
                        : "var(--jp-sidebar)",
                      color: isActive ? meta.cssVar : "var(--jp-text-muted)",
                    }}
                  >
                    {meta.shortLabel}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="truncate text-sm font-medium"
                        style={{ color: isActive ? "var(--jp-text)" : "var(--jp-text-muted)" }}
                      >
                        {meta.label}
                      </span>
                      <span
                        className="font-mono text-[11px] tabular-nums shrink-0"
                        style={{ color: isActive ? meta.cssVar : "var(--jp-text-subtle)" }}
                      >
                        {mastered}%
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="truncate text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                        {stats?.caption ?? meta.subtitle}
                      </span>
                      {due > 0 && (
                        <span
                          className="rounded-[4px] px-1.5 py-0.5 font-mono text-[10px] tabular-nums shrink-0"
                          style={{
                            backgroundColor: "var(--jp-warn-soft)",
                            color: "var(--jp-warn)",
                          }}
                        >
                          {due} due
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      </nav>
    );
  }

  // Horizontal editorial compass line (clean 2-col compact grid on mobile, continuous axis on sm+)
  return (
    <nav aria-label="Japanese learning journey" className={`w-full min-w-0 max-w-full ${className}`}>
      {/* Mobile 2×3 grid so nothing overflows 390px */}
      <ol className="grid grid-cols-2 gap-2 sm:hidden">
        {COURSE_ORDER.map((courseId) => {
          const meta = COURSE_META[courseId];
          const stats = statsByCourse?.[courseId];
          const due = stats?.dueCount ?? getDueCount(courseId);
          const mastered = Math.min(100, Math.max(0, Math.round(stats?.masteredPct ?? 0)));
          const isActive = courseId === focusedCourse;
          return (
            <li key={`m-${courseId}`} className="min-w-0">
              <Link
                href={jpHref(meta.href)}
                onClick={() => handleJump(courseId)}
                aria-current={isActive ? "step" : undefined}
                className="flex h-full min-w-0 flex-col rounded-[8px] border p-2.5 transition-colors"
                style={{
                  borderColor: isActive ? meta.cssVar : "var(--jp-border)",
                  backgroundColor: isActive
                    ? `color-mix(in srgb, ${meta.cssVar} 10%, var(--jp-surface))`
                    : "var(--jp-surface-deep)",
                }}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="font-mono text-[11px] font-semibold tracking-wider"
                    style={{ color: isActive ? meta.cssVar : "var(--jp-text)" }}
                  >
                    {meta.shortLabel}
                  </span>
                  <span className="font-mono text-[10px] tabular-nums" style={{ color: "var(--jp-text-subtle)" }}>
                    {mastered}%
                  </span>
                </div>
                <span className="mt-1 truncate text-[11px]" style={{ color: "var(--jp-text-muted)" }}>
                  {meta.label}
                </span>
                <div
                  className="mt-2 h-1 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: "color-mix(in srgb, var(--jp-text-subtle) 22%, transparent)" }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${mastered}%`, backgroundColor: meta.cssVar }}
                  />
                </div>
                {due > 0 && (
                  <span
                    className="mt-1.5 self-start rounded-[4px] px-1.5 py-0.5 font-mono text-[10px] tabular-nums"
                    style={{ backgroundColor: "var(--jp-warn-soft)", color: "var(--jp-warn)" }}
                  >
                    {due} due
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>

      <div className="hidden sm:block overflow-x-auto no-scrollbar pb-1">
        <ol className="relative flex min-w-[640px] items-stretch justify-between gap-2">
          {/* Continuous compass axis line */}
          <div
            className="pointer-events-none absolute left-6 right-6 top-[18px] h-px"
            style={{ backgroundColor: "var(--jp-border)" }}
            aria-hidden="true"
          />

          {COURSE_ORDER.map((courseId, index) => {
            const meta = COURSE_META[courseId];
            const stats = statsByCourse?.[courseId];
            const due = stats?.dueCount ?? getDueCount(courseId);
            const mastered = Math.min(100, Math.max(0, Math.round(stats?.masteredPct ?? 0)));
            const isActive = courseId === focusedCourse;

            return (
              <li key={courseId} className="relative flex-1 min-w-0">
                <Link
                  href={jpHref(meta.href)}
                  onClick={() => handleJump(courseId)}
                  aria-current={isActive ? "step" : undefined}
                  className="group flex flex-col items-center rounded-[8px] px-2 py-2 text-center transition-colors hover:bg-[var(--jp-surface-hover)]"
                >
                  <span
                    className="relative z-10 flex h-5 w-5 items-center justify-center rounded-full border transition-transform group-hover:scale-110"
                    style={{
                      borderColor: isActive ? meta.cssVar : "var(--jp-border-strong)",
                      backgroundColor: isActive
                        ? meta.cssVar
                        : mastered > 0
                          ? `color-mix(in srgb, ${meta.cssVar} 35%, var(--jp-bg))`
                          : "var(--jp-bg)",
                    }}
                  >
                    {isActive && (
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: "var(--jp-bg)" }}
                      />
                    )}
                  </span>

                  <span
                    className="mt-2 font-mono text-[11px] font-semibold tracking-wider"
                    style={{ color: isActive ? meta.cssVar : "var(--jp-text)" }}
                  >
                    {meta.shortLabel}
                    {index < COURSE_ORDER.length - 1 && (
                      <span className="sr-only"> toward </span>
                    )}
                  </span>
                  <span
                    className="mt-0.5 truncate max-w-full text-[11px]"
                    style={{ color: "var(--jp-text-muted)" }}
                  >
                    {meta.label === "Foundations" ? "Foundations" : meta.subtitle}
                  </span>

                  <div className="mt-2 flex items-center gap-1.5">
                    <div
                      className="h-1 w-10 overflow-hidden rounded-full"
                      style={{ backgroundColor: "color-mix(in srgb, var(--jp-text-subtle) 22%, transparent)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${mastered}%`, backgroundColor: meta.cssVar }}
                      />
                    </div>
                    <span
                      className="font-mono text-[10px] tabular-nums"
                      style={{ color: "var(--jp-text-subtle)" }}
                    >
                      {mastered}%
                    </span>
                  </div>

                  {due > 0 && (
                    <span
                      className="mt-1.5 rounded-[4px] px-1.5 py-0.5 font-mono text-[10px] tabular-nums"
                      style={{
                        backgroundColor: "var(--jp-warn-soft)",
                        color: "var(--jp-warn)",
                      }}
                    >
                      {due} due
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
