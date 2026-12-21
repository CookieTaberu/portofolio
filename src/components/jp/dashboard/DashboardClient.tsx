"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useJpPlatform } from "@/context/JpPlatformContext";
import { groupMistakes } from "@/lib/jp/engine";
import { JourneyCompass, type JourneyCourseStats } from "@/components/jp/shell";
import {
  COURSE_META,
  COURSE_ORDER,
  CourseTag,
  IconAlertCircle,
  IconClock,
  JpBadge,
  JpButton,
  JpEmptyState,
  JpProgressBar,
  JpSurface,
} from "@/components/jp/ui";
import type { CourseId } from "@/lib/jp/db/types";

interface CourseCounts {
  id: CourseId;
  kanjiCount?: number;
  vocabCount?: number;
  grammarCount?: number;
  readingCount?: number;
  lessonCount?: number;
  unitCount?: number;
}

const COURSE_OBJECTIVES: Record<CourseId, string> = {
  foundations: "Read & type all hiragana, katakana, extended loanword pairs, and recognize 50 core kanji components.",
  n5: "Build core sentence structures, 84 foundational kanji, 674 everyday words, and short daily-life reading.",
  n4: "Master core verb conjugations, 169 kanji, 630 words, and connected passages on familiar topics.",
  n3: "Bridge everyday and written Japanese across 387 kanji, 1,659 words, and practical essays.",
  n2: "Develop fluent comprehension of news, commentary, and nuanced grammar across 398 kanji and 1,778 words.",
  n1: "Deepen literacy in formal prose, abstract arguments, and subtle distinctions across 1,345 kanji and 3,070 words.",
};

const CONTINUE_PATH: Record<CourseId, string> = {
  foundations: "/foundations",
  n5: "/learn/n5/path",
  n4: "/learn/n4/path",
  n3: "/learn/n3/path",
  n2: "/learn/n2/path",
  n1: "/learn/n1/path",
};

const DEFAULT_CAPTIONS: Record<CourseId, string> = {
  foundations: "6 units · 230 kana · 50 radicals",
  n5: "84 kanji · 674 words · 81 grammar",
  n4: "169 kanji · 630 words · 98 grammar",
  n3: "387 kanji · 1,659 words · 101 grammar",
  n2: "398 kanji · 1,778 words · 123 grammar",
  n1: "1,345 kanji · 3,070 words · 123 grammar",
};

function computePillarStats(
  masteryMap: ReturnType<typeof useJpPlatform>["masteryMap"],
  matchers: string[]
) {
  let mastered = 0;
  let started = 0;
  for (const [id, rec] of Object.entries(masteryMap)) {
    const key = id.toLowerCase();
    if (matchers.some((m) => key.startsWith(m) || key.includes(`_${m}_`) || key.includes(`:${m}:`))) {
      if (rec.state !== "not_started") started += 1;
      if (rec.state === "mastered") mastered += 1;
    }
  }
  const pct = started > 0 ? Math.round((mastered / started) * 100) : 0;
  return { mastered, started, pct };
}

export function DashboardClient() {
  const {
    hydrated,
    activeCourse,
    setActiveCourse,
    jpHref,
    masteryMap,
    reviewCards,
    completedLessons,
    mistakes,
    dailyGoal,
    getDueCount,
    getUnresolvedMistakeCount,
    getTodayReviewedCount,
    getRecommendations,
  } = useJpPlatform();

  const [courseList, setCourseList] = useState<CourseCounts[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/jp/courses", { cache: "no-store" })
      .then(async (res) => (res.ok ? res.json() : null))
      .then((json: { courses?: CourseCounts[] } | CourseCounts[] | null) => {
        if (cancelled || !json) return;
        const arr = Array.isArray(json) ? json : json.courses;
        if (Array.isArray(arr)) setCourseList(arr);
      })
      .catch(() => {
        // Keep clean fallback captions if API is offline.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeMeta = COURSE_META[activeCourse];
  const dueGlobal = getDueCount();
  const dueActive = getDueCount(activeCourse);
  const totalCards = Object.keys(reviewCards).length;
  const todayReviewed = getTodayReviewedCount();
  const unresolvedCount = getUnresolvedMistakeCount();
  const recommendations = useMemo(() => getRecommendations(), [getRecommendations]);

  const recentMistakeGroups = useMemo(
    () =>
      groupMistakes(
        mistakes
          .filter((m) => !m.resolved)
          .map((m) => ({
            id: m.id,
            targetId: m.targetId,
            exerciseType: m.exerciseType,
            userAnswer: m.userAnswer,
            expectedAnswer: m.expectedAnswer,
            prompt: m.prompt,
            mismatchHint: m.mismatchHint,
            tags: m.tags,
            timestamp: m.lastSeenAt,
          }))
      ).slice(0, 4),
    [mistakes]
  );

  // 4-pillar mastery honestly reads 0% when untouched
  const pillars = useMemo(
    () => [
      {
        label: "Kanji",
        labelJa: "漢字",
        accent: "var(--jp-course-n5)",
        ...computePillarStats(masteryMap, ["kanji", "kan_"]),
        href: activeCourse === "foundations" ? "/foundations/components" : `/learn/${activeCourse}/kanji`,
      },
      {
        label: "Vocabulary",
        labelJa: "語彙",
        accent: "var(--jp-course-n2)",
        ...computePillarStats(masteryMap, ["vocab", "voc_", "word", "jmdict"]),
        href: activeCourse === "foundations" ? "/foundations/katakana" : `/learn/${activeCourse}/vocabulary`,
      },
      {
        label: "Grammar",
        labelJa: "文法",
        accent: "var(--jp-course-n3)",
        ...computePillarStats(masteryMap, ["grammar", "gram_", "comp_"]),
        href: activeCourse === "foundations" ? "/foundations/hiragana" : `/learn/${activeCourse}/grammar`,
      },
      {
        label: "Reading",
        labelJa: "読解",
        accent: "var(--jp-course-n1)",
        ...computePillarStats(masteryMap, ["reading", "read_", "passage"]),
        href: activeCourse === "foundations" ? "/foundations/practice" : `/learn/${activeCourse}/reading`,
      },
    ],
    [masteryMap, activeCourse]
  );

  const statsByCourse = useMemo(() => {
    const map: Partial<Record<CourseId, JourneyCourseStats>> = {};
    for (const cid of COURSE_ORDER) {
      const live = courseList.find((c) => c.id === cid);
      let caption = DEFAULT_CAPTIONS[cid];
      if (live && cid !== "foundations" && typeof live.kanjiCount === "number" && typeof live.vocabCount === "number") {
        caption = `${live.kanjiCount.toLocaleString("en-US")} kanji · ${live.vocabCount.toLocaleString("en-US")} words`;
      } else if (live && cid === "foundations" && live.lessonCount) {
        caption = `${live.unitCount ?? 6} units · ${live.lessonCount} lessons`;
      }
      map[cid] = {
        caption,
        dueCount: getDueCount(cid),
        masteredPct: 0,
      };
    }
    return map;
  }, [courseList, getDueCount]);

  const dailyPct = dailyGoal > 0 ? Math.min(100, Math.round((todayReviewed / dailyGoal) * 100)) : 0;

  return (
    <div className="space-y-8 pb-8">
      {/* Primary Active Course Header */}
      <section className="flex flex-col gap-5 border-b pb-6 lg:flex-row lg:items-end lg:justify-between" style={{ borderColor: "var(--jp-border)" }}>
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <CourseTag courseId={activeCourse} showJapanese />
            <JpBadge tone="neutral" mono>
              {completedLessons.length} lesson{completedLessons.length === 1 ? "" : "s"} completed
            </JpBadge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight" style={{ color: "var(--jp-text)" }}>
            {activeMeta.label} Study Desk
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
            {COURSE_OBJECTIVES[activeCourse]}
          </p>
          <p className="jp-font-mincho text-xs tracking-wide pt-0.5" style={{ color: "var(--jp-text-subtle)" }} lang="ja">
            少しずつ、前へ。 <span className="font-sans">— Little by little, forward.</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <JpButton href={jpHref(CONTINUE_PATH[activeCourse])} variant="primary" size="md">
            Continue {activeMeta.shortLabel === "00" ? "Foundations" : activeMeta.shortLabel} →
          </JpButton>
          <JpButton href={jpHref("/review")} variant="secondary" size="md">
            <IconClock className="h-4 w-4" />
            Review Queue{dueGlobal > 0 ? ` (${dueGlobal})` : ""}
          </JpButton>
        </div>
      </section>

      {/* Journey Compass */}
      <section className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.08em]" style={{ color: "var(--jp-text-subtle)" }}>
            Journey Compass
          </h2>
          <span className="text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
            Select any course to focus — earlier FSRS reviews remain visible.
          </span>
        </div>
        <JpSurface padding="md">
          <JourneyCompass statsByCourse={statsByCourse} onSelectCourse={setActiveCourse} />
        </JpSurface>
      </section>

      {/* Core Two-Column Grid: Recommendations + FSRS Review & Daily Goal */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Explainable Adaptive Recommendations */}
        <section className="lg:col-span-7 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.08em]" style={{ color: "var(--jp-text-subtle)" }}>
              Adaptive Next Steps
            </h2>
            <span className="text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
              Explainable priority ranking
            </span>
          </div>

          {recommendations.length > 0 ? (
            <div className="space-y-2.5">
              {recommendations.slice(0, 4).map((rec) => (
                <div
                  key={rec.id}
                  className="flex flex-col gap-3 rounded-[8px] border p-4 sm:flex-row sm:items-center sm:justify-between"
                  style={{
                    backgroundColor: "var(--jp-surface)",
                    borderColor: "var(--jp-border)",
                  }}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <JpBadge
                        tone={
                          rec.type === "fsrs_due"
                            ? "warn"
                            : rec.type === "mistake_drill"
                              ? "error"
                              : rec.type === "daily_goal"
                                ? "blue"
                                : "neutral"
                        }
                        mono
                      >
                        {rec.type.replace("_", " ")}
                      </JpBadge>
                      <h3 className="text-sm font-medium" style={{ color: "var(--jp-text)" }}>
                        {rec.title}
                      </h3>
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                      {rec.reason}
                    </p>
                  </div>
                  <JpButton href={jpHref(rec.targetRoute)} variant="subtle" size="sm" className="shrink-0">
                    Open →
                  </JpButton>
                </div>
              ))}
            </div>
          ) : (
            <JpEmptyState
              glyph="静"
              title="Ready whenever you are"
              description="Begin with Foundations or take a short placement check so recommendations adapt to your study history."
              action={
                <>
                  <JpButton href={jpHref("/foundations")} variant="primary" size="sm">
                    Start Foundations
                  </JpButton>
                  <JpButton href={jpHref("/practice?mode=placement")} variant="secondary" size="sm">
                    Placement Check
                  </JpButton>
                </>
              }
            />
          )}
        </section>

        {/* FSRS Review Summary + Daily Goal */}
        <section className="lg:col-span-5 space-y-4">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.08em]" style={{ color: "var(--jp-text-subtle)" }}>
            FSRS Due Reviews
          </h2>

          <JpSurface padding="md" className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs" style={{ color: "var(--jp-text-muted)" }}>
                  Due across all courses
                </p>
                <p className="mt-1 font-mono text-3xl font-medium tabular-nums" style={{ color: dueGlobal > 0 ? "var(--jp-warn)" : "var(--jp-text)" }}>
                  {hydrated ? dueGlobal : "—"}
                </p>
                <p className="mt-1 text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                  {dueActive} in {activeMeta.label} · {totalCards} total queued
                </p>
              </div>
              <JpBadge tone={dueGlobal > 0 ? "warn" : "success"} mono>
                {dueGlobal > 0 ? "Due now" : "Caught up"}
              </JpBadge>
            </div>

            <div className="border-t pt-3.5" style={{ borderColor: "var(--jp-border)" }}>
              <JpProgressBar
                label={`Daily goal (${todayReviewed}/${dailyGoal} items)`}
                value={dailyPct}
                accentColor="var(--jp-blue-hi)"
                size="sm"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <JpButton href={jpHref("/review")} variant="primary" size="sm" fullWidth>
                Start Review Session →
              </JpButton>
              <JpButton href={jpHref("/foundations/practice")} variant="secondary" size="sm" fullWidth>
                Foundations Drill
              </JpButton>
            </div>
          </JpSurface>
        </section>
      </div>

      {/* 4-Pillar Skill Mastery */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.08em]" style={{ color: "var(--jp-text-subtle)" }}>
            Skill Mastery (4 Text Pillars)
          </h2>
          <JpButton href={jpHref("/progress")} variant="ghost" size="sm">
            Deduplicated Analytics →
          </JpButton>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((p) => (
            <JpSurface key={p.label} padding="md" className="flex flex-col gap-3">
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                    {p.label}
                  </span>
                  <span className="ml-2 jp-font-jp text-xs" style={{ color: "var(--jp-text-subtle)" }} lang="ja">
                    {p.labelJa}
                  </span>
                </div>
                <span className="font-mono text-sm tabular-nums" style={{ color: p.pct > 0 ? p.accent : "var(--jp-text-subtle)" }}>
                  {hydrated ? `${p.pct}%` : "—"}
                </span>
              </div>
              <JpProgressBar value={hydrated ? p.pct : 0} accentColor={p.accent} />
              <div className="flex items-center justify-between text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                <span>
                  {p.started === 0
                    ? "Not started yet"
                    : `${p.mastered} mastered / ${p.started} practiced`}
                </span>
                <JpButton href={jpHref(p.href)} variant="ghost" size="sm" className="!px-1.5 !min-h-0 !py-0.5 text-[11px]">
                  Go →
                </JpButton>
              </div>
            </JpSurface>
          ))}
        </div>
      </section>

      {/* Recent Mistakes Summary + Quick Jump */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="font-mono text-[11px] uppercase tracking-[0.08em]" style={{ color: "var(--jp-text-subtle)" }}>
                Recent Mistakes
              </h2>
              {unresolvedCount > 0 && (
                <JpBadge tone="error" mono>{unresolvedCount} open</JpBadge>
              )}
            </div>
            <JpButton href={jpHref("/mistakes")} variant="ghost" size="sm">
              Open Notebook →
            </JpButton>
          </div>

          {recentMistakeGroups.length > 0 ? (
            <JpSurface padding="none">
              <ul className="divide-y" style={{ borderColor: "var(--jp-border)" }}>
                {recentMistakeGroups.map((grp) => (
                  <li
                    key={grp.category}
                    className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
                    style={{ borderColor: "var(--jp-border)" }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <IconAlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span className="text-xs font-semibold" style={{ color: "var(--jp-text)" }}>
                          {grp.label}
                        </span>
                        <span className="font-mono text-[10px]" style={{ color: "var(--jp-error)" }}>
                          {grp.count}×
                        </span>
                      </div>
                      <p className="mt-1 text-xs truncate" style={{ color: "var(--jp-text-muted)" }}>
                        {grp.summary}
                      </p>
                    </div>
                    <JpButton
                      href={jpHref(`/mistakes?category=${encodeURIComponent(grp.category)}`)}
                      variant="secondary"
                      size="sm"
                      className="shrink-0"
                    >
                      Review
                    </JpButton>
                  </li>
                ))}
              </ul>
            </JpSurface>
          ) : (
            <JpEmptyState
              glyph="記録"
              title="No unresolved mistakes"
              description="Errors from kana drills, conjugation practice, or exams are automatically grouped here so you can review weak spots."
              action={
                <JpButton href={jpHref("/foundations/practice")} variant="secondary" size="sm">
                  Start Kana Practice
                </JpButton>
              }
            />
          )}
        </section>

        {/* Quick Jump to All 6 Courses */}
        <section className="lg:col-span-5 space-y-3">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.08em]" style={{ color: "var(--jp-text-subtle)" }}>
            All 6 Courses
          </h2>
          <JpSurface padding="none">
            <ul className="divide-y" style={{ borderColor: "var(--jp-border)" }}>
              {COURSE_ORDER.map((cid) => {
                const meta = COURSE_META[cid];
                const isActive = cid === activeCourse;
                const due = getDueCount(cid);
                return (
                  <li key={cid} style={{ borderColor: "var(--jp-border)" }}>
                    <div className="flex items-center justify-between gap-3 px-4 py-3">
                      <div className="min-w-0 flex items-center gap-2.5">
                        <span
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: meta.cssVar }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold" style={{ color: "var(--jp-text)" }}>
                              {meta.label}
                            </span>
                            <span className="jp-font-jp text-[11px]" style={{ color: "var(--jp-text-subtle)" }} lang="ja">
                              {meta.japaneseLabel}
                            </span>
                            {isActive && <JpBadge tone="blue">Active</JpBadge>}
                          </div>
                          <p className="truncate text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                            {statsByCourse[cid]?.caption ?? meta.subtitle}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {due > 0 && <JpBadge tone="warn" mono>{due}</JpBadge>}
                        <JpButton href={jpHref(meta.href)} variant="ghost" size="sm">
                          Open →
                        </JpButton>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </JpSurface>
        </section>
      </div>
    </div>
  );
}
