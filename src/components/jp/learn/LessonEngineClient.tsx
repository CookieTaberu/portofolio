"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useJpPlatform, type LessonTargetInput } from "@/context/JpPlatformContext";
import {
  gradeExercise,
  type ExerciseGradeResult,
  type ExerciseItem,
  type ExerciseResponse,
} from "@/lib/jp/engine";
import { KanjiStrokeViewer } from "@/components/jp/kanji/KanjiStrokeViewer";
import {
  JpBadge,
  JpButton,
  JpEmptyState,
  JpProgressBar,
  JpSurface,
  MasteryBadge,
  RubyText,
  IconArrowLeft,
  IconCheckSquare,
  IconChevronRight,
} from "@/components/jp/ui";
import { CourseHeader } from "./CourseHeader";
import { ExerciseRenderer } from "./ExerciseRenderer";
import {
  COURSE_THEMES,
  asArray,
  fetchJpJson,
  getMasteryState,
  type JlptCourseSlug,
} from "./course-meta";
import type { StrokePath, TargetType } from "@/lib/jp/db/types";

interface LessonKanjiItem {
  id: string;
  character: string;
  primaryMeaningEn?: string | null;
  primaryOnReading?: string | null;
  primaryKunReading?: string | null;
  strokeCount?: number;
  strokes?: StrokePath[] | null;
  strokeAsset?: { strokes?: StrokePath[] } | null;
}

interface LessonVocabItem {
  id: string;
  headword: string;
  primaryReading: string;
  romaji?: string | null;
  primaryGlossEn: string;
  pos?: string[];
  examples?: Array<{ furiganaText?: string | null; japaneseText: string; englishText: string }>;
}

interface LessonGrammarItem {
  id: string;
  pattern: string;
  shortMeaning: string;
  explanationEn?: string;
  formations?: Array<{ structure: string; exampleForm?: string | null }>;
  examples?: Array<{ furiganaText?: string | null; japaneseText: string; englishText: string }>;
}

interface LessonPayload {
  id: string;
  unitId?: string;
  title: string;
  summary?: string;
  lessonType?: string;
  estimatedMinutes?: number;
  objectives?: Array<{ id?: string; code?: string; statement: string } | string>;
  prerequisites?: Array<{
    id?: string;
    prerequisiteId?: string;
    fromNodeId?: string;
    label?: string;
    title?: string;
    relationType?: string;
    rationale?: string;
  }>;
  items?: {
    kanji?: LessonKanjiItem[];
    vocabulary?: LessonVocabItem[];
    grammar?: LessonGrammarItem[];
  };
  kanji?: LessonKanjiItem[];
  vocabulary?: LessonVocabItem[];
  vocab?: LessonVocabItem[];
  grammar?: LessonGrammarItem[];
  exercises?: ExerciseItem[];
  guidedExercises?: ExerciseItem[];
  independentExercises?: ExerciseItem[];
  targets?: LessonTargetInput[];
}

type LessonStep = "overview" | "items" | "guided" | "independent" | "summary";

const STEPS: Array<{ key: LessonStep; label: string }> = [
  { key: "overview", label: "1. Objectives" },
  { key: "items", label: "2. Core Items" },
  { key: "guided", label: "3. Guided Practice" },
  { key: "independent", label: "4. Independent" },
  { key: "summary", label: "5. Summary" },
];

export function LessonEngineClient({
  level,
  lessonId,
}: {
  level: JlptCourseSlug;
  lessonId: string;
}) {
  const {
    jpHref,
    masteryMap,
    completedLessons,
    isLessonCompleted,
    recordLessonComplete,
    recordExerciseAttempt,
    ensureReviewCard,
  } = useJpPlatform();

  const theme = COURSE_THEMES[level];
  const [lesson, setLesson] = useState<LessonPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<LessonStep>("overview");
  const [itemTab, setItemTab] = useState<"kanji" | "vocab" | "grammar">("kanji");
  const [previewKanji, setPreviewKanji] = useState<LessonKanjiItem | null>(null);
  const [previewStrokes, setPreviewStrokes] = useState<StrokePath[] | null>(null);
  const [grades, setGrades] = useState<Record<string, ExerciseGradeResult>>({});
  const [justCompleted, setJustCompleted] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchJpJson<LessonPayload>(`/api/jp/lessons/${encodeURIComponent(lessonId)}`, controller.signal)
      .then((data) => {
        setLesson(data);
        const k = asArray<LessonKanjiItem>(data.items?.kanji ?? data.kanji);
        const v = asArray<LessonVocabItem>(data.items?.vocabulary ?? data.vocabulary ?? data.vocab);
        const g = asArray<LessonGrammarItem>(data.items?.grammar ?? data.grammar);
        if (k.length > 0) {
          setItemTab("kanji");
          setPreviewKanji(k[0]);
        } else if (v.length > 0) {
          setItemTab("vocab");
        } else if (g.length > 0) {
          setItemTab("grammar");
        }
        setLoading(false);
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Could not load lesson.");
        setLoading(false);
      });

    return () => controller.abort();
  }, [lessonId]);

  useEffect(() => {
    if (!previewKanji) {
      setPreviewStrokes(null);
      return;
    }
    const inline = previewKanji.strokes ?? previewKanji.strokeAsset?.strokes;
    if (Array.isArray(inline) && inline.length > 0) {
      setPreviewStrokes(inline);
      return;
    }
    const controller = new AbortController();
    fetchJpJson<{ available?: boolean; strokes?: StrokePath[] }>(
      `/api/jp/stroke/${encodeURIComponent(previewKanji.character)}`,
      controller.signal
    )
      .then((res) => setPreviewStrokes(res.available && Array.isArray(res.strokes) ? res.strokes : []))
      .catch(() => setPreviewStrokes([]));
    return () => controller.abort();
  }, [previewKanji]);

  const kanjiItems = useMemo(
    () => asArray<LessonKanjiItem>(lesson?.items?.kanji ?? lesson?.kanji),
    [lesson]
  );
  const vocabItems = useMemo(
    () => asArray<LessonVocabItem>(lesson?.items?.vocabulary ?? lesson?.vocabulary ?? lesson?.vocab),
    [lesson]
  );
  const grammarItems = useMemo(
    () => asArray<LessonGrammarItem>(lesson?.items?.grammar ?? lesson?.grammar),
    [lesson]
  );

  const { guidedExercises, independentExercises } = useMemo(() => {
    const explicitGuided = asArray<ExerciseItem>(lesson?.guidedExercises);
    const explicitInd = asArray<ExerciseItem>(lesson?.independentExercises);
    if (explicitGuided.length > 0 || explicitInd.length > 0) {
      return { guidedExercises: explicitGuided, independentExercises: explicitInd };
    }
    const all = asArray<ExerciseItem>(lesson?.exercises);
    const mid = Math.ceil(all.length / 2);
    return {
      guidedExercises: all.slice(0, mid),
      independentExercises: all.slice(mid),
    };
  }, [lesson]);

  const missingPrereqs = useMemo(() => {
    return asArray(lesson?.prerequisites).filter((p) => {
      const pid = p.prerequisiteId ?? p.fromNodeId ?? p.id;
      if (!pid) return false;
      if (completedLessons.includes(pid)) return false;
      const state = getMasteryState(masteryMap, pid);
      return state === "not_started" || state === "introduced";
    });
  }, [lesson, completedLessons, masteryMap]);

  const handleGrade = (exercise: ExerciseItem, response: ExerciseResponse) => {
    const result = gradeExercise(exercise, response);
    setGrades((prev) => ({ ...prev, [exercise.id]: result }));
    recordExerciseAttempt({
      targetId: exercise.targetIds?.[0],
      courseId: level,
      jlptLevel: theme.level,
      exerciseType: exercise.type,
      dimension: result.dimension,
      correct: result.isCorrect,
      userAnswer: response.kind === "text" ? response.text : response.kind === "option" ? response.optionId : undefined,
      expectedAnswer: result.correctAnswerDisplay,
      prompt: exercise.prompt,
      mismatchHint: result.mismatchHint,
      tags: exercise.tags,
    });
  };

  const handleCompleteLesson = () => {
    const targets: LessonTargetInput[] = [
      ...asArray<LessonTargetInput>(lesson?.targets),
      ...kanjiItems.map((k) => ({
        targetId: k.id,
        targetType: "kanji" as TargetType,
        courseId: level,
        jlptLevel: theme.level,
        direction: "meaning",
      })),
      ...vocabItems.map((v) => ({
        targetId: v.id,
        targetType: "vocab" as TargetType,
        courseId: level,
        jlptLevel: theme.level,
        direction: "reading",
      })),
      ...grammarItems.map((g) => ({
        targetId: g.id,
        targetType: "grammar" as TargetType,
        courseId: level,
        jlptLevel: theme.level,
        direction: "context",
      })),
    ];

    recordLessonComplete(lessonId, targets, level);

    // Seed FSRS cards across dimensions for core targets
    for (const k of kanjiItems.slice(0, 12)) {
      ensureReviewCard(`${k.id}:meaning`, {
        targetId: k.id,
        targetType: "kanji",
        courseId: level,
        jlptLevel: theme.level,
        direction: "meaning",
      });
      ensureReviewCard(`${k.id}:reading`, {
        targetId: k.id,
        targetType: "kanji",
        courseId: level,
        jlptLevel: theme.level,
        direction: "reading",
      });
    }
    for (const v of vocabItems.slice(0, 18)) {
      ensureReviewCard(`${v.id}:recognition`, {
        targetId: v.id,
        targetType: "vocab",
        courseId: level,
        jlptLevel: theme.level,
        direction: "recognition",
      });
    }
    for (const g of grammarItems.slice(0, 10)) {
      ensureReviewCard(`${g.id}:context`, {
        targetId: g.id,
        targetType: "grammar",
        courseId: level,
        jlptLevel: theme.level,
        direction: "context",
      });
    }

    setJustCompleted(true);
  };

  const practiceStats = useMemo(() => {
    const all = [...guidedExercises, ...independentExercises];
    const graded = all.filter((e) => grades[e.id]);
    const correct = graded.filter((e) => grades[e.id].isCorrect).length;
    return {
      total: all.length,
      answered: graded.length,
      correct,
      accuracy: graded.length > 0 ? Math.round((correct / graded.length) * 100) : 0,
    };
  }, [guidedExercises, independentExercises, grades]);

  const completed = isLessonCompleted(lessonId) || justCompleted;
  const stepIndex = STEPS.findIndex((s) => s.key === step);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <CourseHeader
        level={level}
        activeTab="path"
        title={lesson?.title ?? "Interactive Lesson"}
        subtitle={lesson?.summary}
        hideSubNav
        rightSlot={
          <JpButton variant="ghost" size="sm" href={jpHref(`/learn/${level}/path`)}>
            <IconArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Path</span>
          </JpButton>
        }
      />

      {error && (
        <JpEmptyState
          glyph="欠落"
          title="Could not load lesson"
          description={error}
          action={
            <JpButton variant="secondary" size="sm" href={jpHref(`/learn/${level}/path`)}>
              Return to Learning Path
            </JpButton>
          }
        />
      )}

      {!error && loading && (
        <div className="py-16 text-center text-sm" style={{ color: "var(--jp-text-subtle)" }}>
          Loading lesson content…
        </div>
      )}

      {!error && !loading && lesson && (
        <div className="space-y-6">
          {/* Step bar */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
            {STEPS.map((s, idx) => {
              const active = s.key === step;
              const visited = idx < stepIndex;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setStep(s.key)}
                  className="inline-flex min-h-[38px] shrink-0 items-center rounded-[6px] border px-3 text-xs font-medium cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active
                      ? "var(--jp-blue-soft)"
                      : visited
                        ? "var(--jp-surface)"
                        : "transparent",
                    borderColor: active
                      ? "color-mix(in srgb, var(--jp-blue-hi) 42%, transparent)"
                      : "var(--jp-border)",
                    color: active
                      ? "var(--jp-blue-hi)"
                      : visited
                        ? "var(--jp-text)"
                        : "var(--jp-text-subtle)",
                  }}
                >
                  {s.label}
                </button>
              );
            })}
            {completed && (
              <JpBadge tone="success" className="ml-auto shrink-0">
                Completed
              </JpBadge>
            )}
          </div>

          {/* Step 1: Objectives & Prerequisites */}
          {step === "overview" && (
            <div className="space-y-5">
              <JpSurface padding="lg" className="space-y-4">
                <h2 className="text-base font-semibold" style={{ color: "var(--jp-text)" }}>
                  Lesson Objectives
                </h2>
                {asArray(lesson.objectives).length === 0 ? (
                  <p className="text-sm" style={{ color: "var(--jp-text-muted)" }}>
                    Study the core {theme.level} items below, complete the guided checks, and apply them in independent written practice.
                  </p>
                ) : (
                  <ul className="space-y-2.5 text-sm" style={{ color: "var(--jp-text)" }}>
                    {asArray(lesson.objectives).map((obj, idx) => {
                      const text = typeof obj === "string" ? obj : obj.statement;
                      return (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span
                            className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: theme.accentVar }}
                          />
                          <span>{text}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}

                <div
                  className="grid grid-cols-3 gap-3 border-t pt-4 text-center"
                  style={{ borderColor: "var(--jp-border)" }}
                >
                  <div>
                    <div className="font-mono text-xl font-semibold tabular-nums" style={{ color: "var(--jp-text)" }}>
                      {kanjiItems.length}
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                      Kanji
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-xl font-semibold tabular-nums" style={{ color: "var(--jp-text)" }}>
                      {vocabItems.length}
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                      Vocabulary
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-xl font-semibold tabular-nums" style={{ color: "var(--jp-text)" }}>
                      {grammarItems.length}
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                      Grammar
                    </div>
                  </div>
                </div>
              </JpSurface>

              {/* Prerequisites highlighting missing concepts */}
              {asArray(lesson.prerequisites).length > 0 && (
                <JpSurface padding="md" tone="sidebar" className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                      Prerequisites
                    </h3>
                    {missingPrereqs.length > 0 ? (
                      <JpBadge tone="warn">
                        {missingPrereqs.length} unreviewed
                      </JpBadge>
                    ) : (
                      <JpBadge tone="success">All ready</JpBadge>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {asArray(lesson.prerequisites).map((p, idx) => {
                      const pid = p.prerequisiteId ?? p.fromNodeId ?? p.id ?? `prereq-${idx}`;
                      const missing = missingPrereqs.some(
                        (m) => (m.prerequisiteId ?? m.fromNodeId ?? m.id) === pid
                      );
                      return (
                        <span
                          key={pid}
                          className="inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1 text-xs"
                          style={{
                            borderColor: missing ? "var(--jp-warn)" : "var(--jp-border)",
                            backgroundColor: missing ? "var(--jp-warn-soft)" : "var(--jp-surface)",
                            color: missing ? "var(--jp-warn)" : "var(--jp-text-muted)",
                          }}
                        >
                          <span>{p.label ?? p.title ?? pid}</span>
                          {missing && <span className="font-mono text-[10px]">(review suggested)</span>}
                        </span>
                      );
                    })}
                  </div>
                </JpSurface>
              )}

              <div className="flex justify-end">
                <JpButton variant="primary" onClick={() => setStep("items")}>
                  Continue to Core Items
                  <IconChevronRight className="h-4 w-4" />
                </JpButton>
              </div>
            </div>
          )}

          {/* Step 2: Core Items */}
          {step === "items" && (
            <div className="space-y-5">
              <div className="flex items-center gap-2 border-b pb-2" style={{ borderColor: "var(--jp-border)" }}>
                {(["kanji", "vocab", "grammar"] as const).map((tab) => {
                  const count =
                    tab === "kanji"
                      ? kanjiItems.length
                      : tab === "vocab"
                        ? vocabItems.length
                        : grammarItems.length;
                  const active = itemTab === tab;
                  return (
                    <JpButton
                      key={tab}
                      variant={active ? "subtle" : "ghost"}
                      size="sm"
                      onClick={() => setItemTab(tab)}
                    >
                      {tab === "kanji" ? "Kanji" : tab === "vocab" ? "Vocabulary" : "Grammar"}{" "}
                      <span className="font-mono text-[11px] opacity-75">({count})</span>
                    </JpButton>
                  );
                })}
              </div>

              {itemTab === "kanji" && (
                kanjiItems.length === 0 ? (
                  <JpEmptyState glyph="字" title="No new kanji in this lesson" />
                ) : (
                  <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    <div className="lg:col-span-7 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {kanjiItems.map((k) => {
                        const selected = previewKanji?.id === k.id;
                        return (
                          <button
                            key={k.id}
                            type="button"
                            onClick={() => setPreviewKanji(k)}
                            className="flex flex-col items-center rounded-[8px] border p-3 text-center transition-colors cursor-pointer"
                            style={{
                              backgroundColor: selected ? "var(--jp-blue-soft)" : "var(--jp-surface)",
                              borderColor: selected ? "var(--jp-blue-hi)" : "var(--jp-border)",
                            }}
                          >
                            <span className="jp-font-mincho text-3xl" style={{ color: "var(--jp-text)" }} lang="ja">
                              {k.character}
                            </span>
                            <span className="mt-1 line-clamp-1 text-xs font-medium" style={{ color: "var(--jp-text-muted)" }}>
                              {k.primaryMeaningEn ?? "—"}
                            </span>
                            <div className="mt-2">
                              <MasteryBadge state={getMasteryState(masteryMap, k.id)} compact />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <JpSurface padding="md" className="lg:col-span-5 flex flex-col items-center gap-4">
                      {previewKanji ? (
                        <>
                          <KanjiStrokeViewer
                            character={previewKanji.character}
                            strokes={previewStrokes}
                            size="sm"
                          />
                          <div className="w-full space-y-2 text-center border-t pt-3" style={{ borderColor: "var(--jp-border)" }}>
                            <div className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                              {previewKanji.primaryMeaningEn ?? "—"}
                            </div>
                            <div className="text-xs" style={{ color: "var(--jp-text-muted)" }}>
                              On: {previewKanji.primaryOnReading ?? "—"} · Kun:{" "}
                              {previewKanji.primaryKunReading ?? "—"}
                            </div>
                            <JpButton
                              variant="ghost"
                              size="sm"
                              href={jpHref(`/dictionary/kanji/${encodeURIComponent(previewKanji.character)}`)}
                            >
                              Open Full Study Sheet
                            </JpButton>
                          </div>
                        </>
                      ) : (
                        <p className="text-xs py-12" style={{ color: "var(--jp-text-subtle)" }}>
                          Select a kanji to preview stroke order.
                        </p>
                      )}
                    </JpSurface>
                  </div>
                )
              )}

              {itemTab === "vocab" && (
                vocabItems.length === 0 ? (
                  <JpEmptyState glyph="語" title="No new vocabulary in this lesson" />
                ) : (
                  <JpSurface padding="none" className="divide-y" >
                    {vocabItems.map((v) => (
                      <div key={v.id} className="p-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-baseline gap-2.5">
                            <span className="jp-font-mincho text-xl font-medium" style={{ color: "var(--jp-text)" }} lang="ja">
                              <RubyText text={v.headword !== v.primaryReading ? `{${v.headword}|${v.primaryReading}}` : v.headword} />
                            </span>
                            <span className="text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                              {v.primaryReading}
                            </span>
                          </div>
                          <div className="text-sm" style={{ color: "var(--jp-text-muted)" }}>
                            {v.primaryGlossEn}
                          </div>
                          {asArray(v.examples)[0] && (
                            <div className="pt-1 text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                              <RubyText
                                text={
                                  asArray(v.examples)[0].furiganaText ??
                                  asArray(v.examples)[0].japaneseText
                                }
                              />{" "}
                              — {asArray(v.examples)[0].englishText}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <MasteryBadge state={getMasteryState(masteryMap, v.id)} compact />
                          <JpButton
                            variant="ghost"
                            size="sm"
                            href={jpHref(`/dictionary/vocabulary/${encodeURIComponent(v.id)}`)}
                          >
                            Details
                          </JpButton>
                        </div>
                      </div>
                    ))}
                  </JpSurface>
                )
              )}

              {itemTab === "grammar" && (
                grammarItems.length === 0 ? (
                  <JpEmptyState glyph="文" title="No new grammar patterns in this lesson" />
                ) : (
                  <div className="space-y-4">
                    {grammarItems.map((g) => (
                      <JpSurface key={g.id} padding="md" className="space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="jp-font-mincho text-lg font-semibold" style={{ color: "var(--jp-text)" }} lang="ja">
                              {g.pattern}
                            </h3>
                            <p className="text-sm" style={{ color: "var(--jp-text-muted)" }}>
                              {g.shortMeaning}
                            </p>
                          </div>
                          <MasteryBadge state={getMasteryState(masteryMap, g.id)} compact />
                        </div>
                        {asArray(g.formations).length > 0 && (
                          <div
                            className="rounded-[6px] border px-3.5 py-2.5 font-mono text-xs"
                            style={{
                              backgroundColor: "var(--jp-surface-deep)",
                              borderColor: "var(--jp-border)",
                              color: "var(--jp-blue-hi)",
                            }}
                          >
                            {asArray(g.formations)
                              .map((f) => f.structure)
                              .join("  ·  ")}
                          </div>
                        )}
                        {g.explanationEn && (
                          <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                            {g.explanationEn}
                          </p>
                        )}
                        {asArray(g.examples).slice(0, 2).map((ex, i) => (
                          <div key={i} className="text-xs border-l-2 pl-3 space-y-0.5" style={{ borderColor: theme.accentVar }}>
                            <div style={{ color: "var(--jp-text)" }}>
                              <RubyText text={ex.furiganaText ?? ex.japaneseText} />
                            </div>
                            <div style={{ color: "var(--jp-text-subtle)" }}>{ex.englishText}</div>
                          </div>
                        ))}
                      </JpSurface>
                    ))}
                  </div>
                )
              )}

              <div className="flex items-center justify-between pt-2">
                <JpButton variant="ghost" onClick={() => setStep("overview")}>
                  Back
                </JpButton>
                <JpButton variant="primary" onClick={() => setStep("guided")}>
                  Guided Practice
                  <IconChevronRight className="h-4 w-4" />
                </JpButton>
              </div>
            </div>
          )}

          {/* Step 3: Guided Practice */}
          {step === "guided" && (
            <div className="space-y-4">
              {guidedExercises.length === 0 ? (
                <JpEmptyState
                  glyph="練"
                  title="No guided items for this lesson"
                  description="Continue to independent practice or mark this lesson complete."
                />
              ) : (
                guidedExercises.map((ex, idx) => (
                  <JpSurface key={ex.id} padding="md">
                    <div className="mb-3 font-mono text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                      Guided Check {idx + 1} of {guidedExercises.length}
                    </div>
                    <ExerciseRenderer
                      exercise={ex}
                      gradeResult={grades[ex.id] ?? null}
                      onSubmit={(resp) => handleGrade(ex, resp)}
                      hint="Recall the items introduced in Step 2 before answering."
                    />
                  </JpSurface>
                ))
              )}

              <div className="flex items-center justify-between pt-2">
                <JpButton variant="ghost" onClick={() => setStep("items")}>
                  Back to Items
                </JpButton>
                <JpButton variant="primary" onClick={() => setStep("independent")}>
                  Independent Practice
                  <IconChevronRight className="h-4 w-4" />
                </JpButton>
              </div>
            </div>
          )}

          {/* Step 4: Independent Practice */}
          {step === "independent" && (
            <div className="space-y-4">
              {independentExercises.length === 0 ? (
                <JpEmptyState
                  glyph="試"
                  title="Ready to summarize this lesson"
                  description="Proceed to the summary to record completion and seed your FSRS review queue."
                />
              ) : (
                independentExercises.map((ex, idx) => (
                  <JpSurface key={ex.id} padding="md">
                    <div className="mb-3 font-mono text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                      Independent Check {idx + 1} of {independentExercises.length}
                    </div>
                    <ExerciseRenderer
                      exercise={ex}
                      gradeResult={grades[ex.id] ?? null}
                      onSubmit={(resp) => handleGrade(ex, resp)}
                    />
                  </JpSurface>
                ))
              )}

              <div className="flex items-center justify-between pt-2">
                <JpButton variant="ghost" onClick={() => setStep("guided")}>
                  Back
                </JpButton>
                <JpButton variant="primary" onClick={() => setStep("summary")}>
                  Lesson Summary
                  <IconChevronRight className="h-4 w-4" />
                </JpButton>
              </div>
            </div>
          )}

          {/* Step 5: Summary & Complete Lesson */}
          {step === "summary" && (
            <JpSurface padding="lg" className="space-y-6">
              <div className="space-y-2">
                <h2 className="text-lg font-semibold" style={{ color: "var(--jp-text)" }}>
                  Lesson Summary
                </h2>
                <p className="text-sm" style={{ color: "var(--jp-text-muted)" }}>
                  Completing this lesson logs exposure for its core targets and seeds spaced-repetition cards across reading, meaning, and context dimensions. Long-term mastery develops over future reviews.
                </p>
              </div>

              <div className="max-w-md space-y-2">
                <JpProgressBar
                  label={`Practice accuracy (${practiceStats.correct}/${practiceStats.answered} answered)`}
                  value={practiceStats.accuracy}
                  accentColor={practiceStats.accuracy >= 70 ? "var(--jp-success)" : "var(--jp-warn)"}
                  size="sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 border-t pt-5" style={{ borderColor: "var(--jp-border)" }}>
                {completed ? (
                  <>
                    <span
                      className="inline-flex items-center gap-2 text-sm font-medium"
                      style={{ color: "var(--jp-success)" }}
                    >
                      <IconCheckSquare className="h-4 w-4" />
                      Lesson completed & FSRS cards queued
                    </span>
                    <JpButton variant="primary" href={jpHref(`/learn/${level}/path`)}>
                      Return to Path
                    </JpButton>
                    <JpButton variant="secondary" href={jpHref(`/review?course=${level}`)}>
                      Review Queue
                    </JpButton>
                  </>
                ) : (
                  <>
                    <JpButton variant="primary" size="lg" onClick={handleCompleteLesson}>
                      Complete Lesson
                    </JpButton>
                    <JpButton variant="ghost" onClick={() => setStep("independent")}>
                      Keep Practicing
                    </JpButton>
                  </>
                )}
              </div>

              <div className="text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                Want more drills?{" "}
                <Link
                  href={jpHref(`/learn/${level}/practice?mode=current`)}
                  className="underline hover:text-[var(--jp-text)]"
                >
                  Open {theme.level} Practice Session
                </Link>
              </div>
            </JpSurface>
          )}
        </div>
      )}
    </div>
  );
}
