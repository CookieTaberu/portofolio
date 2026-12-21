"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  COURSE_META,
  COURSE_ORDER,
  CourseTag,
  JpBadge,
  JpProgressBar,
  JpSurface,
} from "@/components/jp/ui";
import { useJpPlatform } from "@/context/JpPlatformContext";
import { computeMasteryAccuracy, getRetrievability } from "@/lib/jp/engine";
import { ToolPageHeader } from "./ToolPageHeader";
import { formatDuration, formatRelativeDate } from "./tool-utils";
import type { CourseId, CourseOverviewDTO } from "@/lib/jp/db/types";

export function ProgressClient() {
  const {
    jpHref,
    masteryMap,
    reviewCards,
    completedLessons,
    examHistory,
    studySessions,
    getDueCount,
    hydrated,
  } = useJpPlatform();

  const [courses, setCourses] = useState<CourseOverviewDTO[]>([]);

  useEffect(() => {
    fetch("/api/jp/courses", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return;
        const json = (await res.json()) as { courses?: CourseOverviewDTO[] } | CourseOverviewDTO[];
        setCourses(Array.isArray(json) ? json : json.courses ?? []);
      })
      .catch(() => {
        // Keep graceful static layout if API unavailable
      });
  }, []);

  // Strictly deduplicated canonical entity analytics (NEVER double-count reused IDs across levels!)
  const stats = useMemo(() => {
    const records = Object.values(masteryMap);
    const counts = {
      mastered: 0,
      proficient: 0,
      developing: 0,
      learning: 0,
      introduced: 0,
      needs_review: 0,
    };
    let accSum = 0;
    let accCount = 0;

    for (const r of records) {
      if (r.state === "mastered") counts.mastered += 1;
      else if (r.state === "proficient") counts.proficient += 1;
      else if (r.state === "developing") counts.developing += 1;
      else if (r.state === "learning") counts.learning += 1;
      else if (r.state === "introduced") counts.introduced += 1;
      else if (r.state === "needs_review") counts.needs_review += 1;

      const a = computeMasteryAccuracy(r);
      if (a.totalAttempts > 0) {
        accSum += a.overall;
        accCount += 1;
      }
    }

    const activeCards = Object.values(reviewCards).filter((c) => c.state !== "new" && c.stability > 0);
    const avgRetentionPct =
      activeCards.length > 0
        ? Math.round(
            (activeCards.reduce((sum, c) => sum + getRetrievability(c, new Date()), 0) /
              activeCards.length) *
              100
          )
        : null;

    const avgAccuracyPct = accCount > 0 ? Math.round((accSum / accCount) * 100) : null;

    return {
      uniqueTracked: records.length,
      counts,
      avgRetentionPct,
      avgAccuracyPct,
      totalFsrsCards: Object.keys(reviewCards).length,
      dueNow: getDueCount(),
    };
  }, [masteryMap, reviewCards, getDueCount]);

  const courseById = useMemo(() => {
    const map = new Map<CourseId, CourseOverviewDTO>();
    for (const c of courses) map.set(c.id, c);
    return map;
  }, [courses]);

  const totalCurriculumTargets = useMemo(() => {
    return courses.reduce(
      (sum, c) => sum + c.kanjiCount + c.vocabCount + c.grammarCount,
      0
    );
  }, [courses]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <ToolPageHeader
        eyebrow="Analytics"
        japaneseLabel="進捗"
        title="Global Progress Analytics"
        description="Canonical deduplicated progress across Foundations and JLPT N5–N1. Every kanji, word, and grammar pattern is counted once globally — never double-counted across levels."
      />

      {/* Top KPI Row */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <JpSurface padding="sm">
          <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
            Unique Mastered
          </div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums" style={{ color: "var(--jp-success)" }}>
            {hydrated ? stats.counts.mastered : 0}
          </div>
          <p className="mt-0.5 text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
            +{hydrated ? stats.counts.proficient : 0} proficient (≥7d stability)
          </p>
        </JpSurface>

        <JpSurface padding="sm">
          <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
            Unique Learning / Tracked
          </div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums" style={{ color: "var(--jp-blue-hi)" }}>
            {hydrated ? stats.uniqueTracked : 0}
          </div>
          <p className="mt-0.5 text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
            {hydrated ? completedLessons.length : 0} lessons completed
          </p>
        </JpSurface>

        <JpSurface padding="sm">
          <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
            FSRS Retention Estimate
          </div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums" style={{ color: "var(--jp-text)" }}>
            {hydrated && stats.avgRetentionPct !== null ? `${stats.avgRetentionPct}%` : "—"}
          </div>
          <p className="mt-0.5 text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
            {hydrated ? `${stats.dueNow} due · ${stats.totalFsrsCards} total cards` : "loading..."}
          </p>
        </JpSurface>

        <JpSurface padding="sm">
          <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
            Needs Review
          </div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums" style={{ color: "var(--jp-warn)" }}>
            {hydrated ? stats.counts.needs_review : 0}
          </div>
          <p className="mt-0.5 text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
            {hydrated && stats.avgAccuracyPct !== null ? `${stats.avgAccuracyPct}% attempt accuracy` : "No graded attempts yet"}
          </p>
        </JpSurface>
      </div>

      {/* State Breakdown Bar */}
      <JpSurface padding="md" className="mb-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--jp-text-subtle)" }}>
            Deduplicated Mastery Distribution
          </h2>
          {totalCurriculumTargets > 0 && (
            <span className="font-mono text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
              Dataset sum across assignments: {totalCurriculumTargets.toLocaleString()} (counts vary per canonical entity)
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6 text-xs">
          {(
            [
              { label: "Mastered", value: stats.counts.mastered, color: "var(--jp-success)" },
              { label: "Proficient", value: stats.counts.proficient, color: "#7AB3AD" },
              { label: "Developing", value: stats.counts.developing, color: "#7E8CE0" },
              { label: "Learning", value: stats.counts.learning, color: "var(--jp-blue-hi)" },
              { label: "Introduced", value: stats.counts.introduced, color: "var(--jp-text-muted)" },
              { label: "Needs review", value: stats.counts.needs_review, color: "var(--jp-warn)" },
            ] as const
          ).map((bucket) => (
            <div
              key={bucket.label}
              className="rounded-[6px] border px-3 py-2"
              style={{ backgroundColor: "var(--jp-surface-deep)", borderColor: "var(--jp-border)" }}
            >
              <div className="flex items-center gap-1.5 text-[11px]" style={{ color: "var(--jp-text-muted)" }}>
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: bucket.color }} />
                {bucket.label}
              </div>
              <div className="mt-1 font-mono text-lg font-semibold tabular-nums" style={{ color: "var(--jp-text)" }}>
                {hydrated ? bucket.value : 0}
              </div>
            </div>
          ))}
        </div>
      </JpSurface>

      {/* 6-Course Matrix */}
      <JpSurface padding="md" className="mb-6">
        <h2 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--jp-text-subtle)" }}>
          6-Course Matrix (Foundations → N1)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b" style={{ borderColor: "var(--jp-border)", color: "var(--jp-text-subtle)" }}>
                <th className="py-2 pr-3 font-mono text-[10px] uppercase">Course</th>
                <th className="py-2 pr-3 font-mono text-[10px] uppercase">Units / Lessons</th>
                <th className="py-2 pr-3 font-mono text-[10px] uppercase">Kanji</th>
                <th className="py-2 pr-3 font-mono text-[10px] uppercase">Vocab</th>
                <th className="py-2 pr-3 font-mono text-[10px] uppercase">Grammar</th>
                <th className="py-2 pr-3 font-mono text-[10px] uppercase">Due FSRS</th>
                <th className="py-2 font-mono text-[10px] uppercase">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: "var(--jp-border)" }}>
              {COURSE_ORDER.map((cid) => {
                const meta = COURSE_META[cid];
                const dto = courseById.get(cid);
                const due = hydrated ? getDueCount(cid) : 0;
                return (
                  <tr key={cid} style={{ borderColor: "var(--jp-border)" }}>
                    <td className="py-2.5 pr-3">
                      <CourseTag courseId={cid} showJapanese />
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums" style={{ color: "var(--jp-text-muted)" }}>
                      {dto ? `${dto.unitCount} / ${dto.lessonCount}` : "—"}
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums" style={{ color: "var(--jp-text)" }}>
                      {dto ? dto.kanjiCount.toLocaleString() : "—"}
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums" style={{ color: "var(--jp-text)" }}>
                      {dto ? dto.vocabCount.toLocaleString() : "—"}
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums" style={{ color: "var(--jp-text)" }}>
                      {dto ? dto.grammarCount.toLocaleString() : "—"}
                    </td>
                    <td className="py-2.5 pr-3">
                      {due > 0 ? (
                        <JpBadge tone="warn" mono>
                          {due}
                        </JpBadge>
                      ) : (
                        <span className="font-mono text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                          0
                        </span>
                      )}
                    </td>
                    <td className="py-2.5">
                      <Link
                        href={jpHref(meta.href)}
                        className="font-medium hover:underline"
                        style={{ color: "var(--jp-blue-hi)" }}
                      >
                        Open →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </JpSurface>

      {/* Recent Exam & Session History */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <JpSurface padding="md">
          <h2 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--jp-text-subtle)" }}>
            Recent Assessments &amp; Mock Exams
          </h2>
          {examHistory.length === 0 ? (
            <p className="text-xs" style={{ color: "var(--jp-text-subtle)" }}>
              No assessments completed yet. Try the{" "}
              <Link href={jpHref("/practice?mode=placement")} className="underline" style={{ color: "var(--jp-blue-hi)" }}>
                Placement Assessment
              </Link>
              .
            </p>
          ) : (
            <ul className="divide-y" style={{ borderColor: "var(--jp-border)" }}>
              {examHistory.slice(0, 6).map((ex) => (
                <li key={ex.id} className="py-2.5 space-y-1.5" style={{ borderColor: "var(--jp-border)" }}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <CourseTag courseId={ex.courseId} compact />
                      <span className="truncate text-xs font-medium" style={{ color: "var(--jp-text)" }}>
                        {ex.title}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-semibold tabular-nums" style={{ color: "var(--jp-text)" }}>
                      {ex.totalCorrect}/{ex.totalQuestions} ({ex.accuracyPct}%)
                    </span>
                  </div>
                  <JpProgressBar value={ex.accuracyPct} accentColor="var(--jp-blue-hi)" size="xs" />
                  <div className="font-mono text-[10px]" style={{ color: "var(--jp-text-subtle)" }}>
                    {formatDuration(ex.elapsedSeconds)} · {formatRelativeDate(ex.completedAt)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </JpSurface>

        <JpSurface padding="md">
          <h2 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: "var(--jp-text-subtle)" }}>
            Recent Study Activity
          </h2>
          {studySessions.length === 0 ? (
            <p className="text-xs" style={{ color: "var(--jp-text-subtle)" }}>
              No study sessions logged yet. Reviewing cards or completing lessons automatically logs
              daily activity.
            </p>
          ) : (
            <ul className="divide-y" style={{ borderColor: "var(--jp-border)" }}>
              {studySessions.slice(0, 8).map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between gap-2 py-2 text-xs"
                  style={{ borderColor: "var(--jp-border)" }}
                >
                  <div className="flex items-center gap-2">
                    <CourseTag courseId={s.courseId} compact />
                    <span className="capitalize" style={{ color: "var(--jp-text)" }}>
                      {s.studyMode}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] tabular-nums" style={{ color: "var(--jp-text-muted)" }}>
                    {s.itemsCorrect}/{s.itemsReviewed} · {s.dateKey}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </JpSurface>
      </div>

      {/* Honest Methodology Note */}
      <p className="mt-6 text-[11px] leading-relaxed" style={{ color: "var(--jp-text-subtle)" }}>
        <strong>Methodology note:</strong> Global counts deduplicate canonical entity IDs inside{" "}
        <code className="font-mono">masteryMap</code>. Course rows are displayed independently
        instead of averaging 5 course percentages together, because N5–N1 have vastly different
        dataset sizes and shared kanji. Retention estimates reflect the instantaneous mean FSRS-5
        retrievability R(t, S) of non-new cards with positive stability.
      </p>
    </div>
  );
}
