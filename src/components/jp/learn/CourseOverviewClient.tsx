"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useJpPlatform } from "@/context/JpPlatformContext";
import {
  COURSE_META,
  JpBadge,
  JpButton,
  JpEmptyState,
  JpProgressBar,
  JpSurface,
  IconArrowLeft,
  IconChevronRight,
  IconRepeat,
  IconLayers,
  IconFileText,
  IconEdit,
  IconClock,
} from "@/components/jp/ui";
import { CourseHeader } from "./CourseHeader";
import {
  COURSE_THEMES,
  asArray,
  fetchJpJson,
  type JlptCourseSlug,
} from "./course-meta";

interface CourseOverviewData {
  id?: string;
  jlptLevel?: string | null;
  title?: string;
  subtitle?: string;
  description?: string;
  estimatedHours?: number | null;
  counts?: {
    units?: number;
    lessons?: number;
    targets?: number;
    kanji?: number;
    vocabulary?: number;
    grammar?: number;
    comparisons?: number;
    readingPassages?: number;
    assessments?: number;
  };
  unitsPreview?: Array<{
    id: string;
    unitNumber?: number;
    title: string;
    titleJa?: string | null;
    description?: string;
  }>;
  unitCount?: number;
  lessonCount?: number;
  kanjiCount?: number;
  vocabCount?: number;
  grammarCount?: number;
  readingCount?: number;
  units?: PathUnitPreview[];
}

interface PathUnitPreview {
  id: string;
  unitNumber?: number;
  unit_number?: number;
  title: string;
  titleJa?: string | null;
  title_ja?: string | null;
  description?: string;
  lessons?: Array<{ id: string; title: string; lessonType?: string; lesson_type?: string }>;
}

export function CourseOverviewClient({ level }: { level: JlptCourseSlug }) {
  const {
    jpHref,
    masteryMap,
    completedLessons,
    getDueCount,
    getUnresolvedMistakeCount,
    examHistory,
  } = useJpPlatform();

  const theme = COURSE_THEMES[level];
  const [course, setCourse] = useState<CourseOverviewData | null>(null);
  const [unitsPreview, setUnitsPreview] = useState<PathUnitPreview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    Promise.all([
      fetchJpJson<CourseOverviewData>(`/api/jp/courses/${level}`, controller.signal),
      fetchJpJson<{ units?: PathUnitPreview[] } | PathUnitPreview[]>(
        `/api/jp/courses/${level}/path`,
        controller.signal
      ).catch(() => null),
    ])
      .then(([courseRes, pathRes]) => {
        setCourse(courseRes);
        const extractedUnits = Array.isArray(pathRes)
          ? pathRes
          : asArray<PathUnitPreview>(pathRes?.units ?? courseRes?.unitsPreview ?? courseRes?.units);
        setUnitsPreview(extractedUnits);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Could not load course overview.");
        setLoading(false);
      });

    return () => controller.abort();
  }, [level]);

  const dueCount = getDueCount(level);
  const mistakeCount = getUnresolvedMistakeCount(level);

  const levelMasteryStats = useMemo(() => {
    const prefix = `${level}:`;
    const lvlUpper = theme.level.toLowerCase();
    const counts = {
      kanji: { total: 0, mastered: 0, started: 0 },
      vocab: { total: 0, mastered: 0, started: 0 },
      grammar: { total: 0, mastered: 0, started: 0 },
      reading: { total: 0, mastered: 0, started: 0 },
    };

    for (const [id, rec] of Object.entries(masteryMap)) {
      const lower = id.toLowerCase();
      const matchesLevel =
        lower.includes(prefix) ||
        lower.includes(`_${lvlUpper}_`) ||
        lower.includes(`-${lvlUpper}-`);
      if (!matchesLevel) continue;

      let pillar: keyof typeof counts | null = null;
      if (lower.includes("kanji")) pillar = "kanji";
      else if (lower.includes("vocab")) pillar = "vocab";
      else if (lower.includes("grammar")) pillar = "grammar";
      else if (lower.includes("reading")) pillar = "reading";
      if (!pillar) continue;

      counts[pillar].total += 1;
      if (rec.state !== "not_started") counts[pillar].started += 1;
      if (rec.state === "mastered") counts[pillar].mastered += 1;
    }

    return counts;
  }, [masteryMap, level, theme.level]);

  const completedInCourse = useMemo(() => {
    const unitLessonIds = new Set<string>();
    for (const u of unitsPreview) {
      for (const l of asArray<{ id: string }>(u.lessons)) {
        unitLessonIds.add(l.id);
      }
    }
    if (unitLessonIds.size === 0) {
      return completedLessons.filter((id) => id.toLowerCase().includes(level)).length;
    }
    return completedLessons.filter((id) => unitLessonIds.has(id)).length;
  }, [completedLessons, unitsPreview, level]);

  const totalLessons =
    course?.counts?.lessons ??
    course?.lessonCount ??
    unitsPreview.reduce((acc, u) => acc + asArray(u.lessons).length, 0);
  const latestExam = useMemo(
    () => examHistory.find((e) => e.courseId === level) ?? null,
    [examHistory, level]
  );

  const kanjiCount = course?.counts?.kanji ?? course?.kanjiCount ?? 0;
  const vocabCount = course?.counts?.vocabulary ?? course?.vocabCount ?? 0;
  const grammarCount = course?.counts?.grammar ?? course?.grammarCount ?? 0;
  const readingCount = course?.counts?.readingPassages ?? course?.readingCount ?? 0;
  const unitCount = course?.counts?.units ?? course?.unitCount ?? (unitsPreview.length || theme.expectedUnits);

  const pct = (part: number, whole: number) =>
    whole > 0 ? Math.min(100, Math.round((part / whole) * 100)) : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <CourseHeader
        level={level}
        activeTab="overview"
        subtitle={theme.description}
        rightSlot={
          <div className="flex flex-wrap items-center gap-2">
            <JpButton variant="secondary" size="sm" href={jpHref(`/learn/${level}/path`)}>
              <IconLayers className="h-3.5 w-3.5" />
              <span>Learning Path</span>
            </JpButton>
            <JpButton variant="primary" size="sm" href={jpHref(`/learn/${level}/practice`)}>
              <IconEdit className="h-3.5 w-3.5" />
              <span>Practice {theme.level}</span>
            </JpButton>
          </div>
        }
      />

      {error && (
        <JpEmptyState
          glyph="接続"
          title="Unable to load live course data"
          description={error}
          action={
            <JpButton variant="secondary" size="sm" onClick={() => window.location.reload()}>
              Retry
            </JpButton>
          }
        />
      )}

      {!error && (
        <div className="space-y-6">
          {/* Asymmetric editorial lead row */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <JpSurface padding="lg" className="lg:col-span-8 flex flex-col justify-between gap-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                  <span className="font-mono uppercase tracking-wider">Imported & Published</span>
                  <span aria-hidden="true">·</span>
                  <span>Text-focused curriculum (listening excluded)</span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {[
                    { label: "Kanji", count: kanjiCount, href: `/learn/${level}/kanji` },
                    { label: "Vocabulary", count: vocabCount, href: `/learn/${level}/vocabulary` },
                    { label: "Grammar", count: grammarCount, href: `/learn/${level}/grammar` },
                    { label: "Readings", count: readingCount, href: `/learn/${level}/reading` },
                  ].map((stat) => (
                    <Link
                      key={stat.label}
                      href={jpHref(stat.href)}
                      className="group rounded-[6px] border p-3 transition-colors hover:border-[var(--jp-border-strong)]"
                      style={{
                        borderColor: "var(--jp-border)",
                        backgroundColor: "var(--jp-surface-deep)",
                      }}
                    >
                      <div
                        className="font-mono text-2xl font-semibold tabular-nums"
                        style={{ color: "var(--jp-text)" }}
                      >
                        {loading ? "—" : stat.count.toLocaleString()}
                      </div>
                      <div
                        className="mt-0.5 flex items-center justify-between text-xs"
                        style={{ color: "var(--jp-text-muted)" }}
                      >
                        <span>{stat.label}</span>
                        <IconChevronRight className="h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              <div
                className="flex flex-wrap items-center justify-between gap-3 border-t pt-4 text-xs"
                style={{ borderColor: "var(--jp-border)", color: "var(--jp-text-muted)" }}
              >
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>
                    <strong className="font-mono text-[var(--jp-text)]">{unitCount}</strong> thematic units
                  </span>
                  <span>
                    <strong className="font-mono text-[var(--jp-text)]">
                      {loading ? "—" : totalLessons}
                    </strong>{" "}
                    lessons
                  </span>
                  <span>
                    <strong className="font-mono text-[var(--jp-text)]">{completedInCourse}</strong>{" "}
                    completed
                  </span>
                </div>
                <span className="font-mono text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                  Mock text timing: {theme.officialTimingSummary}
                </span>
              </div>
            </JpSurface>

            {/* Right column: due reviews & study mode shortcuts */}
            <JpSurface tone="sidebar" padding="md" className="lg:col-span-4 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                    {theme.level} Queue
                  </span>
                  {dueCount > 0 ? (
                    <JpBadge tone="pink" mono>
                      {dueCount} due
                    </JpBadge>
                  ) : (
                    <JpBadge tone="success" mono>
                      Caught up
                    </JpBadge>
                  )}
                </div>

                <div className="mt-3 space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs" style={{ color: "var(--jp-text-muted)" }}>
                      Due FSRS reviews
                    </span>
                    <span className="font-mono text-lg font-semibold tabular-nums" style={{ color: "var(--jp-text)" }}>
                      {dueCount}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs" style={{ color: "var(--jp-text-muted)" }}>
                      Unresolved mistakes
                    </span>
                    <span className="font-mono text-lg font-semibold tabular-nums" style={{ color: mistakeCount > 0 ? "var(--jp-warn)" : "var(--jp-text)" }}>
                      {mistakeCount}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
                <JpButton
                  variant="primary"
                  size="sm"
                  fullWidth
                  href={jpHref(`/review?course=${level}`)}
                >
                  <IconRepeat className="h-3.5 w-3.5" />
                  <span>Review Due Cards</span>
                </JpButton>
                <div className="grid grid-cols-1 gap-1.5">
                  <JpButton
                    variant="secondary"
                    size="sm"
                    fullWidth
                    href={jpHref(`/learn/${level}/practice?mode=current`)}
                  >
                    Current-Level Practice
                  </JpButton>
                  <JpButton
                    variant="secondary"
                    size="sm"
                    fullWidth
                    href={jpHref(`/learn/${level}/practice?mode=cumulative`)}
                  >
                    Cumulative Practice
                  </JpButton>
                  <JpButton
                    variant="ghost"
                    size="sm"
                    fullWidth
                    href={jpHref(`/learn/${level}/practice?mode=weakness`)}
                  >
                    Weakness Review
                  </JpButton>
                </div>
              </div>
            </JpSurface>
          </div>

          {/* Four-pillar mastery bars */}
          <JpSurface padding="md">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                  Four-Pillar Mastery ({theme.level})
                </h2>
                <p className="mt-0.5 text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                  Long-term mastery requires repeated FSRS retention and multi-dimension recall — never a single answer.
                </p>
              </div>
              <JpButton variant="ghost" size="sm" href={jpHref(`/learn/${level}/progress`)}>
                Detailed Breakdown
                <IconChevronRight className="h-3.5 w-3.5" />
              </JpButton>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {[
                {
                  key: "kanji" as const,
                  label: "Kanji",
                  denom: kanjiCount,
                  href: `/learn/${level}/kanji`,
                  accent: "var(--jp-blue-hi)",
                },
                {
                  key: "vocab" as const,
                  label: "Vocabulary",
                  denom: vocabCount,
                  href: `/learn/${level}/vocabulary`,
                  accent: "var(--jp-pink)",
                },
                {
                  key: "grammar" as const,
                  label: "Grammar",
                  denom: grammarCount,
                  href: `/learn/${level}/grammar`,
                  accent: "var(--jp-success)",
                },
                {
                  key: "reading" as const,
                  label: "Reading",
                  denom: readingCount,
                  href: `/learn/${level}/reading`,
                  accent: theme.accentVar,
                },
              ].map((pillar) => {
                const stats = levelMasteryStats[pillar.key];
                const masteredPct = pct(stats.mastered, pillar.denom);
                const startedPct = pct(stats.started, pillar.denom);
                return (
                  <div key={pillar.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <Link
                        href={jpHref(pillar.href)}
                        className="font-medium hover:underline"
                        style={{ color: "var(--jp-text)" }}
                      >
                        {pillar.label}
                      </Link>
                      <span className="font-mono tabular-nums" style={{ color: "var(--jp-text-muted)" }}>
                        {stats.mastered} mastered · {stats.started} started / {pillar.denom}
                      </span>
                    </div>
                    <JpProgressBar
                      masteredPct={masteredPct}
                      completedPct={startedPct}
                      coveragePct={pillar.denom > 0 ? 100 : 0}
                      accentColor={pillar.accent}
                      size="sm"
                    />
                  </div>
                );
              })}
            </div>
          </JpSurface>

          {/* Roadmap Preview + Transition Readiness */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <JpSurface padding="md" className="lg:col-span-7">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                  Unit Roadmap Preview
                </h2>
                <JpButton variant="ghost" size="sm" href={jpHref(`/learn/${level}/path`)}>
                  View all {unitCount} units
                  <IconChevronRight className="h-3.5 w-3.5" />
                </JpButton>
              </div>

              {loading ? (
                <div className="py-8 text-center text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                  Loading curriculum units…
                </div>
              ) : unitsPreview.length === 0 ? (
                <div className="py-8 text-center text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                  Unit roadmap metadata is not yet available.
                </div>
              ) : (
                <div className="divide-y" style={{ borderColor: "var(--jp-border)" }}>
                  {unitsPreview.slice(0, 6).map((unit, idx) => {
                    const num = unit.unitNumber ?? unit.unit_number ?? idx + 1;
                    const titleJa = unit.titleJa ?? unit.title_ja;
                    const unitLessons = asArray<{ id: string }>(unit.lessons);
                    const done = unitLessons.filter((l) => completedLessons.includes(l.id)).length;
                    return (
                      <Link
                        key={unit.id}
                        href={jpHref(`/learn/${level}/path#unit-${unit.id}`)}
                        className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-[var(--jp-surface-hover)] px-2 -mx-2 rounded-[6px]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="font-mono text-xs tabular-nums shrink-0"
                            style={{ color: theme.accentVar }}
                          >
                            {String(num).padStart(2, "0")}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium" style={{ color: "var(--jp-text)" }}>
                              {unit.title}
                            </div>
                            {titleJa && (
                              <div className="truncate text-xs" style={{ color: "var(--jp-text-subtle)" }} lang="ja">
                                {titleJa}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 text-xs font-mono tabular-nums" style={{ color: "var(--jp-text-muted)" }}>
                          <span>
                            {done}/{unitLessons.length || "—"}
                          </span>
                          <IconChevronRight className="h-3.5 w-3.5 opacity-60" />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </JpSurface>

            {/* Transition Readiness & Exam Card */}
            <JpSurface padding="md" className="lg:col-span-5 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span style={{ color: theme.accentVar }}>
                    <IconFileText className="h-4 w-4" />
                  </span>
                  <h2 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                    Transition Readiness
                  </h2>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                  {theme.transitionNote}
                </p>

                <div
                  className="rounded-[6px] border p-3.5 space-y-2"
                  style={{
                    backgroundColor: "var(--jp-surface-deep)",
                    borderColor: "var(--jp-border)",
                  }}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span style={{ color: "var(--jp-text-muted)" }}>Latest text mock exam</span>
                    {latestExam ? (
                      <JpBadge tone="blue" mono>
                        {Math.round(latestExam.accuracyPct)}% raw
                      </JpBadge>
                    ) : (
                      <span className="font-mono text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                        Not attempted
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                    <IconClock className="h-3.5 w-3.5" />
                    <span>{theme.officialTimingSummary}</span>
                  </div>
                  <p className="text-[11px] leading-relaxed" style={{ color: "var(--jp-text-subtle)" }}>
                    Partial text-section simulation only (listening excluded). Not an official JLPT score.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
                <JpButton
                  variant="ghost"
                  size="sm"
                  href={jpHref(COURSE_META[theme.prevCourse].href)}
                >
                  <IconArrowLeft className="h-3.5 w-3.5" />
                  <span>{COURSE_META[theme.prevCourse].shortLabel}</span>
                </JpButton>
                <div className="flex items-center gap-2">
                  <JpButton variant="secondary" size="sm" href={jpHref(`/learn/${level}/exam`)}>
                    Take Mock Exam
                  </JpButton>
                  {theme.nextCourse && (
                    <JpButton
                      variant="subtle"
                      size="sm"
                      href={jpHref(COURSE_META[theme.nextCourse].href)}
                    >
                      <span>{COURSE_META[theme.nextCourse].shortLabel}</span>
                      <IconChevronRight className="h-3.5 w-3.5" />
                    </JpButton>
                  )}
                </div>
              </div>
            </JpSurface>
          </div>
        </div>
      )}
    </div>
  );
}
