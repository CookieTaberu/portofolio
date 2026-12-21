"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useJpPlatform } from "@/context/JpPlatformContext";
import {
  gradeExercise,
  type ExerciseGradeResult,
  type ExerciseItem,
  type ExerciseResponse,
} from "@/lib/jp/engine";
import {
  JpBadge,
  JpButton,
  JpEmptyState,
  JpProgressBar,
  JpSurface,
  IconClock,
} from "@/components/jp/ui";
import { CourseHeader } from "./CourseHeader";
import { ExerciseRenderer } from "./ExerciseRenderer";
import {
  COURSE_THEMES,
  asArray,
  fetchJpJson,
  formatTimer,
  type JlptCourseSlug,
} from "./course-meta";

type PracticeMode = "current" | "cumulative" | "weakness" | "custom";
type PracticeCategory = "all" | "kanji" | "vocab" | "grammar" | "conjugation" | "sentence";

const CATEGORIES: Array<{ value: PracticeCategory; label: string }> = [
  { value: "all", label: "Mixed" },
  { value: "kanji", label: "Kanji" },
  { value: "vocab", label: "Vocabulary" },
  { value: "grammar", label: "Grammar" },
  { value: "conjugation", label: "Conjugation" },
  { value: "sentence", label: "Sentences" },
];

export function PracticeSessionClient({ level }: { level: JlptCourseSlug }) {
  const searchParams = useSearchParams();
  const { jpHref, mistakes, recordExerciseAttempt } = useJpPlatform();
  const theme = COURSE_THEMES[level];

  const initialMode = ((): PracticeMode => {
    const param = searchParams?.get("mode");
    if (param === "cumulative" || param === "weakness" || param === "custom") return param;
    return "current";
  })();

  const [mode, setMode] = useState<PracticeMode>(initialMode);
  const [category, setCategory] = useState<PracticeCategory>("all");
  const [count, setCount] = useState<number>(10);
  const [useTimer, setUseTimer] = useState(false);

  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exercises, setExercises] = useState<ExerciseItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [grades, setGrades] = useState<Record<string, ExerciseGradeResult>>({});
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [finished, setFinished] = useState(false);

  const weaknessTargetIds = useMemo(() => {
    return Array.from(
      new Set(
        mistakes
          .filter((m) => !m.resolved && m.targetId && (!m.courseId || m.courseId === level))
          .map((m) => m.targetId as string)
      )
    ).slice(0, 30);
  }, [mistakes, level]);

  useEffect(() => {
    if (!started || finished || !useTimer) return;
    const id = window.setInterval(() => {
      setSecondsElapsed((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [started, finished, useTimer]);

  const startSession = useCallback(async () => {
    setLoading(true);
    setError(null);
    setGrades({});
    setCurrentIdx(0);
    setSecondsElapsed(0);
    setFinished(false);

    const params = new URLSearchParams({
      mode,
      courseId: level,
      level: theme.level,
      category,
      count: String(count),
      seed: String(Date.now()),
    });
    if (mode === "weakness" && weaknessTargetIds.length > 0) {
      params.set("targetIds", weaknessTargetIds.join(","));
    }

    try {
      const res = await fetchJpJson<{ items?: ExerciseItem[]; exercises?: ExerciseItem[] } | ExerciseItem[]>(
        `/api/jp/exercises?${params.toString()}`
      );
      const list = Array.isArray(res) ? res : asArray<ExerciseItem>(res.exercises ?? res.items);
      setExercises(list);
      setStarted(true);
      setLoading(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not generate exercises.");
      setLoading(false);
    }
  }, [mode, level, theme.level, category, count, weaknessTargetIds]);

  const handleGrade = (ex: ExerciseItem, response: ExerciseResponse) => {
    const result = gradeExercise(ex, response);
    setGrades((prev) => ({ ...prev, [ex.id]: result }));
    recordExerciseAttempt({
      targetId: ex.targetIds?.[0],
      courseId: level,
      jlptLevel: ex.jlptLevel ?? theme.level,
      exerciseType: ex.type,
      dimension: result.dimension,
      correct: result.isCorrect,
      userAnswer:
        response.kind === "text"
          ? response.text
          : response.kind === "option"
            ? response.optionId
            : undefined,
      expectedAnswer: result.correctAnswerDisplay,
      prompt: ex.prompt,
      mismatchHint: result.mismatchHint,
      tags: ex.tags,
    });
  };

  const summary = useMemo(() => {
    const total = exercises.length;
    const answered = exercises.filter((e) => grades[e.id]).length;
    const correct = exercises.filter((e) => grades[e.id]?.isCorrect).length;
    return {
      total,
      answered,
      correct,
      accuracy: answered > 0 ? Math.round((correct / answered) * 100) : 0,
    };
  }, [exercises, grades]);

  const currentEx = exercises[currentIdx];

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      <CourseHeader
        level={level}
        activeTab="practice"
        title={`${theme.title} Practice Session`}
        subtitle="Strict written grading across kanji, vocabulary, grammar, conjugation, and sentence comprehension. Mistakes are logged automatically."
      />

      {!started && (
        <JpSurface padding="lg" className="space-y-6">
          {/* 4 Modes */}
          <div className="space-y-2.5">
            <label className="font-mono text-[11px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
              Practice Mode
            </label>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {[
                {
                  key: "current" as const,
                  title: `Current-Level (${theme.level})`,
                  desc: `Targeted items strictly from ${theme.level}.`,
                },
                {
                  key: "cumulative" as const,
                  title: `Cumulative (up to ${theme.level})`,
                  desc: "Interleaves earlier foundations and lower JLPT levels.",
                },
                {
                  key: "weakness" as const,
                  title: "Weakness Review",
                  desc:
                    weaknessTargetIds.length > 0
                      ? `Focuses on ${weaknessTargetIds.length} unresolved mistake item${weaknessTargetIds.length === 1 ? "" : "s"}.`
                      : "Revisits challenging items (no unresolved mistakes yet).",
                },
                {
                  key: "custom" as const,
                  title: "Custom Practice",
                  desc: "Pick category, length (5–30), and optional timer.",
                },
              ].map((m) => {
                const active = mode === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setMode(m.key)}
                    aria-pressed={active}
                    className="rounded-[8px] border p-3.5 text-left transition-colors cursor-pointer"
                    style={{
                      backgroundColor: active ? "var(--jp-blue-soft)" : "var(--jp-surface-deep)",
                      borderColor: active ? theme.accentVar : "var(--jp-border)",
                    }}
                  >
                    <div className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                      {m.title}
                    </div>
                    <div className="mt-1 text-xs" style={{ color: "var(--jp-text-muted)" }}>
                      {m.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Options */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 border-t pt-5" style={{ borderColor: "var(--jp-border)" }}>
            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: "var(--jp-text-muted)" }}>
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PracticeCategory)}
                className="min-h-[40px] w-full rounded-[6px] border px-3 text-sm"
                style={{
                  backgroundColor: "var(--jp-surface-deep)",
                  borderColor: "var(--jp-border)",
                  color: "var(--jp-text)",
                }}
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{ color: "var(--jp-text-muted)" }}>
                Question Count ({count})
              </label>
              <input
                type="range"
                min={5}
                max={30}
                step={5}
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="w-full accent-[var(--jp-blue)] mt-2.5"
              />
            </div>

            <div className="flex items-end pb-1">
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer" style={{ color: "var(--jp-text-muted)" }}>
                <input
                  type="checkbox"
                  checked={useTimer}
                  onChange={(e) => setUseTimer(e.target.checked)}
                  className="h-4 w-4 accent-[var(--jp-blue)]"
                />
                <span>Show elapsed session timer</span>
              </label>
            </div>
          </div>

          {error && (
            <p className="text-xs" style={{ color: "var(--jp-error)" }}>
              {error}
            </p>
          )}

          <div className="flex justify-end">
            <JpButton variant="primary" size="lg" disabled={loading} onClick={startSession}>
              {loading ? "Preparing session…" : `Start ${count}-Question Session`}
            </JpButton>
          </div>
        </JpSurface>
      )}

      {started && !finished && exercises.length === 0 && (
        <JpEmptyState
          glyph="練"
          title="No exercises returned"
          description="Try selecting Mixed category or Current-Level mode."
          action={
            <JpButton variant="secondary" onClick={() => setStarted(false)}>
              Back to Setup
            </JpButton>
          }
        />
      )}

      {started && !finished && currentEx && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <JpBadge tone="neutral" mono>
                Question {currentIdx + 1} / {exercises.length}
              </JpBadge>
              <JpBadge tone="blue" mono>
                {summary.correct} correct
              </JpBadge>
            </div>
            <div className="flex items-center gap-3">
              {useTimer && (
                <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums" style={{ color: "var(--jp-text-muted)" }}>
                  <IconClock className="h-3.5 w-3.5" />
                  {formatTimer(secondsElapsed)}
                </span>
              )}
              <JpButton variant="ghost" size="sm" onClick={() => setStarted(false)}>
                End Session
              </JpButton>
            </div>
          </div>

          <JpProgressBar
            value={Math.round(((currentIdx + (grades[currentEx.id] ? 1 : 0)) / exercises.length) * 100)}
            accentColor={theme.accentVar}
          />

          <JpSurface padding="lg">
            <ExerciseRenderer
              key={currentEx.id}
              exercise={currentEx}
              gradeResult={grades[currentEx.id] ?? null}
              onSubmit={(resp) => handleGrade(currentEx, resp)}
              hint={
                grades[currentEx.id] && !grades[currentEx.id].isCorrect
                  ? "This miss was recorded in your Mistake Notebook with prerequisite tags."
                  : undefined
              }
            />

            {grades[currentEx.id] && !grades[currentEx.id].isCorrect && (
              <div className="mt-3 text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                Logged to Mistake Notebook. Review earlier concepts in{" "}
                <a href={jpHref("/mistakes")} className="underline" style={{ color: "var(--jp-blue-hi)" }}>
                  Mistakes
                </a>{" "}
                if this pattern repeats.
              </div>
            )}

            <div className="mt-6 flex items-center justify-between border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
              <JpButton
                variant="ghost"
                size="sm"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              >
                Previous
              </JpButton>
              {currentIdx < exercises.length - 1 ? (
                <JpButton
                  variant={grades[currentEx.id] ? "primary" : "secondary"}
                  size="sm"
                  onClick={() => setCurrentIdx((i) => Math.min(exercises.length - 1, i + 1))}
                >
                  Next Question
                </JpButton>
              ) : (
                <JpButton
                  variant="primary"
                  size="sm"
                  onClick={() => setFinished(true)}
                >
                  Finish Session
                </JpButton>
              )}
            </div>
          </JpSurface>
        </div>
      )}

      {started && finished && (
        <JpSurface padding="lg" className="space-y-6">
          <div>
            <h2 className="text-xl font-semibold" style={{ color: "var(--jp-text)" }}>
              Session Summary
            </h2>
            <p className="mt-1 text-sm" style={{ color: "var(--jp-text-muted)" }}>
              {summary.correct} of {summary.answered} answered correctly ({summary.accuracy}%).
              {useTimer && ` Time elapsed: ${formatTimer(secondsElapsed)}.`}
            </p>
          </div>
          <JpProgressBar value={summary.accuracy} accentColor={theme.accentVar} size="sm" />
          <div className="flex flex-wrap items-center gap-2.5">
            <JpButton variant="primary" onClick={() => setStarted(false)}>
              New Session
            </JpButton>
            <JpButton variant="secondary" href={jpHref("/mistakes")}>
              Review Mistake Notebook
            </JpButton>
            <JpButton variant="ghost" href={jpHref(`/learn/${level}`)}>
              Course Overview
            </JpButton>
          </div>
        </JpSurface>
      )}
    </div>
  );
}
