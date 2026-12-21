"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useJpPlatform } from "@/context/JpPlatformContext";
import {
  JpBadge,
  JpButton,
  JpEmptyState,
  JpProgressBar,
  JpSurface,
  MASTERY_META,
} from "@/components/jp/ui";
import { CourseHeader } from "./CourseHeader";
import {
  COURSE_THEMES,
  MASTERY_BREAKDOWN_ORDER,
  asArray,
  fetchJpJson,
  type JlptCourseSlug,
} from "./course-meta";
import type { MasteryState } from "@/lib/jp/db/types";

interface CourseMetrics {
  counts?: {
    units?: number;
    lessons?: number;
    kanji?: number;
    vocabulary?: number;
    grammar?: number;
    readingPassages?: number;
  };
  unitCount?: number;
  lessonCount?: number;
  kanjiCount?: number;
  vocabCount?: number;
  grammarCount?: number;
  readingCount?: number;
}

export function CourseProgressClient({ level }: { level: JlptCourseSlug }) {
  const { jpHref, masteryMap, completedLessons, getDueCount, examHistory } = useJpPlatform();
  const theme = COURSE_THEMES[level];

  const [course, setCourse] = useState<CourseMetrics | null>(null);
  const [lessonIds, setLessonIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    Promise.all([
      fetchJpJson<CourseMetrics>(`/api/jp/courses/${level}`, controller.signal),
      fetchJpJson<{ units?: Array<{ lessons?: Array<{ id: string }> }> }>(
        `/api/jp/courses/${level}/path`,
        controller.signal
      ).catch(() => null),
    ])
      .then(([c, p]) => {
        setCourse(c);
        const ids: string[] = [];
        for (const u of asArray<{ lessons?: Array<{ id: string }> }>(p?.units)) {
          for (const l of asArray<{ id: string }>(u.lessons)) {
            ids.push(l.id);
          }
        }
        setLessonIds(ids);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Could not load progress metrics.");
        setLoading(false);
      });

    return () => controller.abort();
  }, [level]);

  const publishedTotal =
    (course?.counts?.kanji ?? course?.kanjiCount ?? 0) +
    (course?.counts?.vocabulary ?? course?.vocabCount ?? 0) +
    (course?.counts?.grammar ?? course?.grammarCount ?? 0) +
    (course?.counts?.readingPassages ?? course?.readingCount ?? 0);

  const totalLessons = course?.counts?.lessons ?? course?.lessonCount ?? lessonIds.length;
  const completedInCourse = useMemo(() => {
    if (lessonIds.length === 0) {
      return completedLessons.filter((id) => id.toLowerCase().includes(level)).length;
    }
    return completedLessons.filter((id) => lessonIds.includes(id)).length;
  }, [completedLessons, lessonIds, level]);

  const stateCounts = useMemo(() => {
    const counts: Record<MasteryState, number> = {
      not_started: 0,
      introduced: 0,
      learning: 0,
      developing: 0,
      proficient: 0,
      mastered: 0,
      needs_review: 0,
    };
    const lvlLower = theme.level.toLowerCase();
    let tracked = 0;

    for (const [id, rec] of Object.entries(masteryMap)) {
      const lower = id.toLowerCase();
      if (
        lower.includes(`${level}:`) ||
        lower.includes(`_${lvlLower}_`) ||
        lower.includes(`-${lvlLower}-`)
      ) {
        counts[rec.state] += 1;
        tracked += 1;
      }
    }

    counts.not_started = Math.max(0, publishedTotal - tracked);
    return counts;
  }, [masteryMap, level, theme.level, publishedTotal]);

  const lessonPct =
    totalLessons > 0 ? Math.min(100, Math.round((completedInCourse / totalLessons) * 100)) : 0;
  // Never report 100% mastered unless every single published target is truly mastered!
  const masteredPct =
    publishedTotal > 0
      ? stateCounts.mastered === publishedTotal
        ? 100
        : Math.min(99, Math.round((stateCounts.mastered / publishedTotal) * 100))
      : 0;

  const dueCount = getDueCount(level);
  const levelExams = useMemo(
    () => examHistory.filter((e) => e.courseId === level),
    [examHistory, level]
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <CourseHeader
        level={level}
        activeTab="progress"
        title={`${theme.title} Progress`}
        subtitle="Honest separation between imported dataset coverage, published curriculum, lesson completion, and demonstrated long-term mastery."
      />

      {error && (
        <JpEmptyState glyph="進捗" title="Could not load progress" description={error} />
      )}

      {!error && loading && (
        <div className="py-16 text-center text-sm" style={{ color: "var(--jp-text-subtle)" }}>
          Loading {theme.title} metrics…
        </div>
      )}

      {!error && !loading && (
        <div className="space-y-6">
          {/* Four distinct metric cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: "Dataset Coverage",
                value: publishedTotal.toLocaleString(),
                note: "OpenJLPT + JMdict + KANJIDIC2 imported",
                accent: "var(--jp-text-muted)",
              },
              {
                label: "Published Curriculum",
                value: `${course?.counts?.units ?? course?.unitCount ?? theme.expectedUnits} units`,
                note: `${totalLessons} bite-sized lessons`,
                accent: theme.accentVar,
              },
              {
                label: "Lesson Completion",
                value: `${lessonPct}%`,
                note: `${completedInCourse} of ${totalLessons} lessons finished`,
                accent: "var(--jp-blue-hi)",
              },
              {
                label: "Demonstrated Mastery",
                value: `${masteredPct}%`,
                note: `${stateCounts.mastered} of ${publishedTotal} targets mastered`,
                accent: "var(--jp-success)",
              },
            ].map((m) => (
              <JpSurface key={m.label} padding="md">
                <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                  {m.label}
                </div>
                <div className="mt-2 font-mono text-2xl font-semibold tabular-nums" style={{ color: m.accent }}>
                  {m.value}
                </div>
                <div className="mt-1 text-xs" style={{ color: "var(--jp-text-muted)" }}>
                  {m.note}
                </div>
              </JpSurface>
            ))}
          </div>

          {/* 7-state mastery breakdown bar */}
          <JpSurface padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                7-State Mastery Distribution ({theme.level})
              </h2>
              <JpBadge tone={dueCount > 0 ? "pink" : "success"} mono>
                {dueCount} due for review
              </JpBadge>
            </div>

            <div className="flex h-3.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--jp-surface-deep)" }}>
              {MASTERY_BREAKDOWN_ORDER.map((state) => {
                const count = stateCounts[state];
                if (count <= 0 || publishedTotal <= 0) return null;
                const widthPct = (count / publishedTotal) * 100;
                return (
                  <div
                    key={state}
                    title={`${MASTERY_META[state].label}: ${count}`}
                    style={{
                      width: `${Math.max(widthPct, 0.5)}%`,
                      backgroundColor: MASTERY_META[state].colorVar,
                    }}
                  />
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
              {MASTERY_BREAKDOWN_ORDER.map((state) => {
                const meta = MASTERY_META[state];
                return (
                  <div key={state} className="flex items-center justify-between text-xs border-b pb-2" style={{ borderColor: "var(--jp-border)" }}>
                    <span className="inline-flex items-center gap-1.5" style={{ color: "var(--jp-text-muted)" }}>
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: meta.colorVar }} />
                      {meta.label}
                    </span>
                    <span className="font-mono tabular-nums font-medium" style={{ color: "var(--jp-text)" }}>
                      {stateCounts[state].toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>

            <p className="text-[11px] leading-relaxed" style={{ color: "var(--jp-text-subtle)" }}>
              Notice: Reading or completing a lesson moves targets to <em>Introduced</em> — never straight to <em>Mastered</em>. Reaching 100% requires FSRS stability ≥21 days, ≥4 reps, ≥85% accuracy across ≥2 dimensions, and zero active lapses on every published target.
            </p>
          </JpSurface>

          {/* Layered progress vs Lesson completion */}
          <JpSurface padding="md" className="space-y-4">
            <h2 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
              Mastery vs Completion Comparison
            </h2>
            <JpProgressBar
              label={`Lesson Completion vs Mastered Targets (${theme.level})`}
              masteredPct={masteredPct}
              completedPct={lessonPct}
              coveragePct={100}
              showLegend
              size="sm"
            />
          </JpSurface>

          {/* Exam History */}
          <JpSurface padding="md" className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                Text-Section Mock Exam History
              </h2>
              <JpButton variant="secondary" size="sm" href={jpHref(`/learn/${level}/exam`)}>
                Take Mock Exam
              </JpButton>
            </div>

            {levelExams.length === 0 ? (
              <p className="text-xs py-4" style={{ color: "var(--jp-text-subtle)" }}>
                No {theme.level} mock exams attempted yet.
              </p>
            ) : (
              <div className="divide-y" style={{ borderColor: "var(--jp-border)" }}>
                {levelExams.map((e) => (
                  <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                    <div>
                      <div className="font-medium" style={{ color: "var(--jp-text)" }}>{e.title}</div>
                      <div style={{ color: "var(--jp-text-subtle)" }}>
                        {new Date(e.completedAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 font-mono">
                      <span>{e.totalCorrect}/{e.totalQuestions}</span>
                      <JpBadge tone="blue" mono>{Math.round(e.accuracyPct)}%</JpBadge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </JpSurface>
        </div>
      )}
    </div>
  );
}
