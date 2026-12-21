"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useJpPlatform } from "@/context/JpPlatformContext";
import {
  JpBadge,
  JpButton,
  JpEmptyState,
  JpProgressBar,
  JpSurface,
  IconChevronDown,
  IconChevronRight,
  IconCheckSquare,
} from "@/components/jp/ui";
import { CourseHeader } from "./CourseHeader";
import {
  COURSE_THEMES,
  asArray,
  fetchJpJson,
  type JlptCourseSlug,
} from "./course-meta";

interface PathLesson {
  id: string;
  lessonNumber?: number;
  lesson_number?: number;
  slug?: string;
  title: string;
  lessonType?: string;
  lesson_type?: string;
  summary?: string;
  targetCount?: number;
  target_count?: number;
  estimatedMinutes?: number;
  estimated_minutes?: number;
  prerequisites?: Array<{ id?: string; fromNodeId?: string; from_node_id?: string; label?: string }>;
}

interface PathUnit {
  id: string;
  unitNumber?: number;
  unit_number?: number;
  slug?: string;
  title: string;
  titleJa?: string | null;
  title_ja?: string | null;
  description?: string;
  focusTags?: string[];
  estimatedMinutes?: number;
  estimated_minutes?: number;
  lessons?: PathLesson[];
  prerequisites?: Array<{ id?: string; fromNodeId?: string; from_node_id?: string; rationale?: string }>;
}

const LESSON_TYPE_LABEL: Record<string, string> = {
  kanji: "Kanji",
  vocabulary: "Vocabulary",
  grammar: "Grammar",
  grammar_comparison: "Comparison",
  reading: "Reading",
  practice: "Practice",
  checkpoint: "Checkpoint",
  review: "Review",
};

export function LearningPathClient({ level }: { level: JlptCourseSlug }) {
  const { jpHref, completedLessons } = useJpPlatform();
  const theme = COURSE_THEMES[level];

  const [units, setUnits] = useState<PathUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [filterStatus, setFilterStatus] = useState<"all" | "incomplete" | "completed">("all");

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchJpJson<{ units?: PathUnit[] } | PathUnit[]>(
      `/api/jp/courses/${level}/path`,
      controller.signal
    )
      .then((res) => {
        const list = Array.isArray(res) ? res : asArray<PathUnit>(res?.units);
        setUnits(list);
        const initial: Record<string, boolean> = {};
        if (list[0]) initial[list[0].id] = true;
        if (list[1]) initial[list[1].id] = true;
        setExpanded(initial);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Could not load learning path.");
        setLoading(false);
      });

    return () => controller.abort();
  }, [level]);

  const stats = useMemo(() => {
    let total = 0;
    let done = 0;
    for (const u of units) {
      for (const l of asArray<PathLesson>(u.lessons)) {
        total += 1;
        if (completedLessons.includes(l.id)) done += 1;
      }
    }
    return { total, done, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
  }, [units, completedLessons]);

  const toggleUnit = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    for (const u of units) next[u.id] = true;
    setExpanded(next);
  };

  const collapseAll = () => setExpanded({});

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <CourseHeader
        level={level}
        activeTab="path"
        title={`${theme.title} Learning Path`}
        subtitle={`${units.length || theme.expectedUnits} thematic units broken into bite-sized lessons (12–25 targets each).`}
        rightSlot={
          <div className="flex items-center gap-2">
            <JpButton variant="ghost" size="sm" onClick={expandAll}>
              Expand all
            </JpButton>
            <JpButton variant="ghost" size="sm" onClick={collapseAll}>
              Collapse
            </JpButton>
          </div>
        }
      />

      {/* Path progress bar & filter */}
      <JpSurface padding="sm" className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1 max-w-md">
          <JpProgressBar
            label={`Lessons completed (${stats.done}/${stats.total})`}
            value={stats.pct}
            accentColor={theme.accentVar}
            size="sm"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {(["all", "incomplete", "completed"] as const).map((key) => {
            const active = filterStatus === key;
            return (
              <JpButton
                key={key}
                variant={active ? "subtle" : "ghost"}
                size="sm"
                onClick={() => setFilterStatus(key)}
                ariaPressed={active}
              >
                {key === "all" ? "All" : key === "incomplete" ? "Remaining" : "Completed"}
              </JpButton>
            );
          })}
        </div>
      </JpSurface>

      {error && (
        <JpEmptyState
          glyph="経路"
          title="Could not load learning path"
          description={error}
          action={
            <JpButton variant="secondary" size="sm" onClick={() => window.location.reload()}>
              Retry
            </JpButton>
          }
        />
      )}

      {!error && loading && (
        <div className="py-16 text-center text-sm" style={{ color: "var(--jp-text-subtle)" }}>
          Loading {theme.title} units and lessons…
        </div>
      )}

      {!error && !loading && units.length === 0 && (
        <JpEmptyState
          glyph="余白"
          title="No units published yet"
          description="Run the data ingestion pipeline to populate the unit roadmap."
        />
      )}

      {!error && !loading && units.length > 0 && (
        <div className="space-y-3">
          {units.map((unit, idx) => {
            const num = unit.unitNumber ?? unit.unit_number ?? idx + 1;
            const titleJa = unit.titleJa ?? unit.title_ja;
            const allLessons = asArray<PathLesson>(unit.lessons);
            const filteredLessons = allLessons.filter((l) => {
              const done = completedLessons.includes(l.id);
              if (filterStatus === "completed") return done;
              if (filterStatus === "incomplete") return !done;
              return true;
            });
            const completedCount = allLessons.filter((l) => completedLessons.includes(l.id)).length;
            const isOpen = Boolean(expanded[unit.id]);
            const prereqs = asArray(unit.prerequisites);

            if (filterStatus !== "all" && filteredLessons.length === 0) return null;

            return (
              <JpSurface key={unit.id} padding="none" as="article">
                <button
                  id={`unit-${unit.id}`}
                  type="button"
                  onClick={() => toggleUnit(unit.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-start justify-between gap-4 p-4 text-left transition-colors hover:bg-[var(--jp-surface-hover)] cursor-pointer sm:p-5"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span
                      className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border font-mono text-xs font-semibold tabular-nums"
                      style={{
                        color: theme.accentVar,
                        borderColor: `color-mix(in srgb, ${theme.accentVar} 38%, transparent)`,
                        backgroundColor: `color-mix(in srgb, ${theme.accentVar} 10%, transparent)`,
                      }}
                    >
                      {String(num).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-semibold sm:text-base" style={{ color: "var(--jp-text)" }}>
                          {unit.title}
                        </h2>
                        {titleJa && (
                          <span className="text-xs" style={{ color: "var(--jp-text-subtle)" }} lang="ja">
                            {titleJa}
                          </span>
                        )}
                        {allLessons.length > 0 && completedCount === allLessons.length && (
                          <JpBadge tone="success" mono>
                            Complete
                          </JpBadge>
                        )}
                      </div>
                      {unit.description && (
                        <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                          {unit.description}
                        </p>
                      )}
                      {prereqs.length > 0 && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {prereqs.map((pr, pIdx) => (
                            <JpBadge key={pIdx} tone="neutral" mono>
                              Requires: {pr.fromNodeId ?? pr.from_node_id ?? pr.id}
                            </JpBadge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 pt-1">
                    <span
                      className="font-mono text-xs tabular-nums"
                      style={{ color: "var(--jp-text-muted)" }}
                    >
                      {completedCount}/{allLessons.length}
                    </span>
                    {isOpen ? (
                      <span style={{ color: "var(--jp-text-subtle)" }}>
                        <IconChevronDown className="h-4 w-4" />
                      </span>
                    ) : (
                      <span style={{ color: "var(--jp-text-subtle)" }}>
                        <IconChevronRight className="h-4 w-4" />
                      </span>
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t divide-y" style={{ borderColor: "var(--jp-border)" }}>
                    {filteredLessons.length === 0 ? (
                      <div className="px-5 py-4 text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                        No lessons match the current filter.
                      </div>
                    ) : (
                      filteredLessons.map((lesson, lIdx) => {
                        const done = completedLessons.includes(lesson.id);
                        const lType = lesson.lessonType ?? lesson.lesson_type ?? "vocabulary";
                        const targetCount = lesson.targetCount ?? lesson.target_count;
                        const estMin = lesson.estimatedMinutes ?? lesson.estimated_minutes;
                        const lNum = lesson.lessonNumber ?? lesson.lesson_number ?? lIdx + 1;
                        return (
                          <div
                            key={lesson.id}
                            className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <span
                                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px]"
                                style={{
                                  color: done ? "var(--jp-success)" : "var(--jp-text-subtle)",
                                }}
                                aria-hidden="true"
                              >
                                {done ? (
                                  <IconCheckSquare className="h-4 w-4" />
                                ) : (
                                  <span className="font-mono text-[11px] tabular-nums">{lNum}</span>
                                )}
                              </span>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Link
                                    href={jpHref(`/learn/${level}/lesson/${lesson.id}`)}
                                    className="text-sm font-medium hover:underline"
                                    style={{ color: "var(--jp-text)" }}
                                  >
                                    {lesson.title}
                                  </Link>
                                  <JpBadge tone="neutral" mono>
                                    {LESSON_TYPE_LABEL[lType] ?? lType}
                                  </JpBadge>
                                  {done && <JpBadge tone="success">Done</JpBadge>}
                                </div>
                                <div
                                  className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px]"
                                  style={{ color: "var(--jp-text-subtle)" }}
                                >
                                  {typeof targetCount === "number" && (
                                    <span className="font-mono">{targetCount} targets</span>
                                  )}
                                  {typeof estMin === "number" && (
                                    <span className="font-mono">~{estMin} min</span>
                                  )}
                                  {lesson.summary && (
                                    <span className="truncate max-w-md">{lesson.summary}</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="shrink-0 pl-8 sm:pl-0">
                              <JpButton
                                variant={done ? "secondary" : "subtle"}
                                size="sm"
                                href={jpHref(`/learn/${level}/lesson/${lesson.id}`)}
                              >
                                {done ? "Review Lesson" : "Start Lesson"}
                              </JpButton>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </JpSurface>
            );
          })}
        </div>
      )}
    </div>
  );
}
