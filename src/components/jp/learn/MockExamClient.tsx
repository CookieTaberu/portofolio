"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  RubyText,
  IconAlertCircle,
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

interface ExamSectionDTO {
  id: string;
  sectionNumber?: number;
  title: string;
  titleJa?: string | null;
  durationMinutes?: number;
  duration_minutes?: number;
  description?: string | null;
  questions?: ExerciseItem[];
}

interface AssessmentDTO {
  id: string;
  courseId?: string;
  jlptLevel?: string | null;
  assessmentType?: string;
  title: string;
  description?: string;
  totalMinutes?: number;
  total_minutes?: number;
  disclaimer?: string;
  partialSimulation?: boolean;
  listeningExcluded?: boolean;
  sections?: ExamSectionDTO[];
  sectionsWithQuestions?: ExamSectionDTO[];
}

type ExamPhase = "intro" | "active" | "review";

export function MockExamClient({ level }: { level: JlptCourseSlug }) {
  const { jpHref, recordExamResult, recordExerciseAttempt } = useJpPlatform();
  const theme = COURSE_THEMES[level];

  const [assessment, setAssessment] = useState<AssessmentDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [phase, setPhase] = useState<ExamPhase>("intro");
  const [sectionIdx, setSectionIdx] = useState(0);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [responses, setResponses] = useState<Record<string, ExerciseResponse>>({});
  const [remainingSeconds, setRemainingSeconds] = useState(theme.totalTextMinutes * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [results, setResults] = useState<Record<string, ExerciseGradeResult>>({});
  const [autoSubmitted, setAutoSubmitted] = useState(false);

  const submittedRef = useRef(false);

  // Discover exact mock assessment ID via GET /api/jp/assessments, then fetch hydrated exam
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchJpJson<{ items?: AssessmentDTO[]; assessments?: AssessmentDTO[] } | AssessmentDTO[]>(
      `/api/jp/assessments`,
      controller.signal
    )
      .then(async (listRes) => {
        const list = Array.isArray(listRes)
          ? listRes
          : asArray<AssessmentDTO>(listRes.assessments ?? listRes.items);
        const target = list.find(
          (a) =>
            (a.assessmentType === "mock_exam" || a.id.startsWith("mock")) &&
            ((a.courseId ?? "").toLowerCase() === level ||
              (a.jlptLevel ?? "").toLowerCase() === level ||
              a.id.toLowerCase().includes(level))
        );
        const targetId = target?.id ?? `mock_${level}`;
        const detail = await fetchJpJson<AssessmentDTO>(
          `/api/jp/assessments/${encodeURIComponent(targetId)}`,
          controller.signal
        );
        setAssessment(detail);
        const totalMin = detail.totalMinutes ?? detail.total_minutes ?? theme.totalTextMinutes;
        setRemainingSeconds(totalMin * 60);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Could not load mock exam.");
        setLoading(false);
      });

    return () => controller.abort();
  }, [level, theme.totalTextMinutes]);

  const sections = useMemo(
    () => asArray<ExamSectionDTO>(assessment?.sectionsWithQuestions ?? assessment?.sections),
    [assessment]
  );

  const handleSubmitExam = useCallback(
    (timedOut = false) => {
      if (submittedRef.current || !assessment) return;
      submittedRef.current = true;
      if (timedOut) setAutoSubmitted(true);

      const gradedMap: Record<string, ExerciseGradeResult> = {};
      const sectionScores = sections.map((sec) => {
        const qs = asArray<ExerciseItem>(sec.questions);
        let correct = 0;
        for (const q of qs) {
          const resp = responses[q.id];
          const graded = resp
            ? gradeExercise(q, resp)
            : {
                exerciseId: q.id,
                type: q.type,
                dimension: "context" as const,
                isCorrect: false,
                score: 0,
                feedback: "Unanswered.",
                explanation: q.explanation,
                correctAnswerDisplay:
                  q.options?.find((o) => o.isCorrect || o.id === q.correctOptionId)?.text ??
                  q.acceptedAnswers?.[0],
              };
          gradedMap[q.id] = graded;
          if (graded.isCorrect) correct += 1;

          recordExerciseAttempt({
            targetId: q.targetIds?.[0],
            courseId: level,
            jlptLevel: theme.level,
            exerciseType: q.type,
            dimension: graded.dimension,
            correct: graded.isCorrect,
            userAnswer:
              resp?.kind === "text"
                ? resp.text
                : resp?.kind === "option"
                  ? resp.optionId
                  : undefined,
            expectedAnswer: graded.correctAnswerDisplay,
            prompt: q.prompt,
            mismatchHint: graded.mismatchHint,
            tags: q.tags,
          });
        }
        const total = qs.length;
        return {
          sectionId: sec.id,
          title: sec.title,
          correct,
          total,
          accuracyPct: total > 0 ? Math.round((correct / total) * 100) : 0,
        };
      });

      const totalCorrect = sectionScores.reduce((acc, s) => acc + s.correct, 0);
      const totalQuestions = sectionScores.reduce((acc, s) => acc + s.total, 0);

      recordExamResult({
        assessmentId: assessment.id,
        courseId: level,
        title: assessment.title,
        totalCorrect,
        totalQuestions,
        elapsedSeconds,
        sectionScores,
      });

      setResults(gradedMap);
      setPhase("review");
    },
    [assessment, sections, responses, elapsedSeconds, level, theme.level, recordExamResult, recordExerciseAttempt]
  );

  // Live countdown timer
  useEffect(() => {
    if (phase !== "active") return;
    const id = window.setInterval(() => {
      setElapsedSeconds((e) => e + 1);
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          handleSubmitExam(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, handleSubmitExam]);

  const activeSection = sections[sectionIdx] ?? null;
  const activeQuestions = useMemo(
    () => asArray<ExerciseItem>(activeSection?.questions),
    [activeSection]
  );
  const activeQuestion = activeQuestions[questionIdx] ?? null;

  const totalQuestions = useMemo(
    () => sections.reduce((acc, s) => acc + asArray(s.questions).length, 0),
    [sections]
  );
  const answeredCount = useMemo(
    () => Object.keys(responses).length,
    [responses]
  );

  const reviewStats = useMemo(() => {
    const perSection = sections.map((sec) => {
      const qs = asArray<ExerciseItem>(sec.questions);
      const correct = qs.filter((q) => results[q.id]?.isCorrect).length;
      return {
        id: sec.id,
        title: sec.title,
        correct,
        total: qs.length,
        pct: qs.length > 0 ? Math.round((correct / qs.length) * 100) : 0,
      };
    });
    const correct = perSection.reduce((a, s) => a + s.correct, 0);
    const total = perSection.reduce((a, s) => a + s.total, 0);
    return {
      perSection,
      correct,
      total,
      pct: total > 0 ? Math.round((correct / total) * 100) : 0,
    };
  }, [sections, results]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <CourseHeader
        level={level}
        activeTab="exam"
        title={`${theme.title} Timed Text Mock Exam`}
        hideSubNav={phase === "active"}
        rightSlot={
          phase === "active" ? (
            <div className="flex items-center gap-3">
              <div
                className="inline-flex items-center gap-1.5 rounded-[6px] border px-3 py-1.5 font-mono text-sm font-semibold tabular-nums"
                style={{
                  backgroundColor: remainingSeconds < 300 ? "var(--jp-error-soft)" : "var(--jp-surface)",
                  borderColor: remainingSeconds < 300 ? "var(--jp-error)" : "var(--jp-border)",
                  color: remainingSeconds < 300 ? "var(--jp-error)" : "var(--jp-text)",
                }}
              >
                <IconClock className="h-4 w-4" />
                <span>{formatTimer(remainingSeconds)}</span>
              </div>
              <JpButton variant="primary" size="sm" onClick={() => handleSubmitExam(false)}>
                Submit Exam
              </JpButton>
            </div>
          ) : undefined
        }
      />

      {/* Explicit Honest Simulation Banner */}
      <div
        className="mb-6 flex items-start gap-2.5 rounded-[8px] border px-4 py-3 text-xs leading-relaxed"
        style={{
          backgroundColor: "var(--jp-warn-soft)",
          borderColor: "color-mix(in srgb, var(--jp-warn) 35%, transparent)",
          color: "var(--jp-text)",
        }}
      >
        <span className="mt-0.5 shrink-0" style={{ color: "var(--jp-warn)" }}>
          <IconAlertCircle className="h-4 w-4" />
        </span>
        <span>
          <strong>Partial Text-Section Simulation (Listening Excluded)</strong> — Raw section accuracy only; not an official JLPT pass/fail or scaled score.
        </span>
      </div>

      {error && (
        <JpEmptyState glyph="試験" title="Could not load mock exam" description={error} />
      )}

      {!error && loading && (
        <div className="py-16 text-center text-sm" style={{ color: "var(--jp-text-subtle)" }}>
          Loading {theme.title} mock exam blueprint…
        </div>
      )}

      {/* Intro Phase */}
      {!error && !loading && assessment && phase === "intro" && (
        <JpSurface padding="lg" className="space-y-6">
          <div className="space-y-2">
            <h2 className="text-lg font-semibold" style={{ color: "var(--jp-text)" }}>
              {assessment.title}
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
              {assessment.description ?? theme.officialTimingSummary}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {sections.length > 0
              ? sections.map((sec, i) => (
                  <div
                    key={sec.id}
                    className="rounded-[6px] border p-4 space-y-1"
                    style={{ borderColor: "var(--jp-border)", backgroundColor: "var(--jp-surface-deep)" }}
                  >
                    <div className="font-mono text-[10px] uppercase" style={{ color: theme.accentVar }}>
                      Section {sec.sectionNumber ?? i + 1} · {sec.durationMinutes ?? sec.duration_minutes ?? theme.totalTextMinutes} min
                    </div>
                    <div className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                      {sec.title}
                    </div>
                    {sec.titleJa && (
                      <div className="text-xs" style={{ color: "var(--jp-text-subtle)" }} lang="ja">
                        {sec.titleJa}
                      </div>
                    )}
                    <div className="pt-1 font-mono text-[11px]" style={{ color: "var(--jp-text-muted)" }}>
                      {asArray(sec.questions).length} hydrated written items
                    </div>
                  </div>
                ))
              : theme.sectionTimings.map((sec, i) => (
                  <div
                    key={i}
                    className="rounded-[6px] border p-4 space-y-1"
                    style={{ borderColor: "var(--jp-border)", backgroundColor: "var(--jp-surface-deep)" }}
                  >
                    <div className="font-mono text-[10px] uppercase" style={{ color: theme.accentVar }}>
                      Section {i + 1} · {sec.minutes} min
                    </div>
                    <div className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                      {sec.label}
                    </div>
                  </div>
                ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
            <span className="font-mono text-xs" style={{ color: "var(--jp-text-muted)" }}>
              Official text-section limit: {assessment.totalMinutes ?? theme.totalTextMinutes} min · {totalQuestions} questions
            </span>
            <JpButton
              variant="primary"
              size="lg"
              disabled={totalQuestions === 0}
              onClick={() => {
                submittedRef.current = false;
                setPhase("active");
                setSectionIdx(0);
                setQuestionIdx(0);
                setElapsedSeconds(0);
                setAutoSubmitted(false);
              }}
            >
              Begin Timed Exam
            </JpButton>
          </div>
        </JpSurface>
      )}

      {/* Active Distraction-Free Exam Phase */}
      {!error && !loading && phase === "active" && activeQuestion && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Question Area */}
          <div className="lg:col-span-8 space-y-4">
            {/* Section tabs */}
            {sections.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {sections.map((sec, idx) => (
                  <JpButton
                    key={sec.id}
                    variant={idx === sectionIdx ? "subtle" : "ghost"}
                    size="sm"
                    onClick={() => {
                      setSectionIdx(idx);
                      setQuestionIdx(0);
                    }}
                  >
                    S{idx + 1}: {sec.title}
                  </JpButton>
                ))}
              </div>
            )}

            <JpSurface padding="lg">
              <div className="mb-3 flex items-center justify-between text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                <span className="font-mono">
                  Section {sectionIdx + 1} · Question {questionIdx + 1} of {activeQuestions.length}
                </span>
                <span className="font-mono">
                  {answeredCount}/{totalQuestions} answered
                </span>
              </div>

              <ExerciseRenderer
                key={activeQuestion.id}
                exercise={activeQuestion}
                examMode
                selectedResponse={responses[activeQuestion.id] ?? null}
                onDraftChange={(resp) => {
                  if (!resp) {
                    setResponses((prev) => {
                      const next = { ...prev };
                      delete next[activeQuestion.id];
                      return next;
                    });
                  } else {
                    setResponses((prev) => ({ ...prev, [activeQuestion.id]: resp }));
                  }
                }}
                onSubmit={(resp) => {
                  setResponses((prev) => ({ ...prev, [activeQuestion.id]: resp }));
                }}
              />

              <div className="mt-6 flex items-center justify-between border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
                <JpButton
                  variant="ghost"
                  size="sm"
                  disabled={questionIdx === 0 && sectionIdx === 0}
                  onClick={() => {
                    if (questionIdx > 0) setQuestionIdx((q) => q - 1);
                    else if (sectionIdx > 0) {
                      const prevLen = asArray(sections[sectionIdx - 1].questions).length;
                      setSectionIdx((s) => s - 1);
                      setQuestionIdx(Math.max(0, prevLen - 1));
                    }
                  }}
                >
                  Previous
                </JpButton>
                <JpButton
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    if (questionIdx < activeQuestions.length - 1) {
                      setQuestionIdx((q) => q + 1);
                    } else if (sectionIdx < sections.length - 1) {
                      setSectionIdx((s) => s + 1);
                      setQuestionIdx(0);
                    }
                  }}
                  disabled={sectionIdx === sections.length - 1 && questionIdx === activeQuestions.length - 1}
                >
                  Next
                </JpButton>
              </div>
            </JpSurface>
          </div>

          {/* Question Palette */}
          <aside className="lg:col-span-4 lg:sticky lg:top-20">
            <JpSurface padding="md" tone="sidebar" className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                  Question Palette
                </span>
                <span className="font-mono tabular-nums" style={{ color: "var(--jp-text-muted)" }}>
                  {totalQuestions - answeredCount} left
                </span>
              </div>

              {sections.map((sec, sIdx) => (
                <div key={sec.id} className="space-y-2">
                  <div className="text-[11px] font-medium truncate" style={{ color: "var(--jp-text-muted)" }}>
                    S{sIdx + 1}: {sec.title}
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {asArray<ExerciseItem>(sec.questions).map((q, qIdx) => {
                      const isCurrent = sIdx === sectionIdx && qIdx === questionIdx;
                      const isAnswered = Boolean(responses[q.id]);
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => {
                            setSectionIdx(sIdx);
                            setQuestionIdx(qIdx);
                          }}
                          className="h-8 rounded-[5px] border font-mono text-[11px] tabular-nums cursor-pointer transition-colors"
                          style={{
                            borderColor: isCurrent
                              ? theme.accentVar
                              : isAnswered
                                ? "var(--jp-blue-hi)"
                                : "var(--jp-border)",
                            backgroundColor: isCurrent
                              ? "var(--jp-blue-soft)"
                              : isAnswered
                                ? "color-mix(in srgb, var(--jp-success) 18%, transparent)"
                                : "var(--jp-surface-deep)",
                            color: isCurrent
                              ? "var(--jp-blue-hi)"
                              : isAnswered
                                ? "var(--jp-success)"
                                : "var(--jp-text-subtle)",
                          }}
                        >
                          {qIdx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}

              <div className="border-t pt-3" style={{ borderColor: "var(--jp-border)" }}>
                <JpButton variant="primary" size="sm" fullWidth onClick={() => handleSubmitExam(false)}>
                  Finish & Grade Exam
                </JpButton>
              </div>
            </JpSurface>
          </aside>
        </div>
      )}

      {/* Post-Exam Review Phase */}
      {phase === "review" && (
        <div className="space-y-6">
          <JpSurface padding="lg" className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold" style={{ color: "var(--jp-text)" }}>
                  Post-Exam Review {autoSubmitted && "(Auto-submitted on timeout)"}
                </h2>
                <p className="mt-1 text-sm" style={{ color: "var(--jp-text-muted)" }}>
                  Raw text accuracy: {reviewStats.correct}/{reviewStats.total} ({reviewStats.pct}%) · Elapsed {formatTimer(elapsedSeconds)}
                </p>
              </div>
              <JpBadge tone={reviewStats.pct >= 75 ? "success" : reviewStats.pct >= 55 ? "blue" : "warn"} mono>
                {reviewStats.pct}% raw
              </JpBadge>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {reviewStats.perSection.map((s) => (
                <JpProgressBar
                  key={s.id}
                  label={`${s.title} (${s.correct}/${s.total})`}
                  value={s.pct}
                  accentColor={s.pct >= 70 ? "var(--jp-success)" : "var(--jp-warn)"}
                  size="sm"
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <JpButton variant="primary" size="sm" href={jpHref(`/learn/${level}/practice?mode=weakness`)}>
                Practice Weaknesses
              </JpButton>
              <JpButton variant="secondary" size="sm" href={jpHref("/mistakes")}>
                Open Mistake Notebook
              </JpButton>
              <JpButton
                variant="ghost"
                size="sm"
                onClick={() => {
                  setResponses({});
                  setResults({});
                  setRemainingSeconds((assessment?.totalMinutes ?? theme.totalTextMinutes) * 60);
                  setPhase("intro");
                }}
              >
                Retake Exam
              </JpButton>
            </div>
          </JpSurface>

          {/* Question-by-question explanations */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
              Answer Explanations
            </h3>
            {sections.flatMap((sec) => asArray<ExerciseItem>(sec.questions)).map((q, idx) => {
              const g = results[q.id];
              return (
                <JpSurface key={q.id} padding="md" className="space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono" style={{ color: "var(--jp-text-subtle)" }}>
                      Q{idx + 1} · {q.type}
                    </span>
                    <JpBadge tone={g?.isCorrect ? "success" : "error"}>
                      {g?.isCorrect ? "Correct" : "Review"}
                    </JpBadge>
                  </div>
                  <div className="text-sm font-medium" style={{ color: "var(--jp-text)" }}>
                    <RubyText text={q.prompt} />
                  </div>
                  {g?.correctAnswerDisplay && (
                    <div style={{ color: "var(--jp-success)" }}>
                      Correct answer: <span lang="ja">{g.correctAnswerDisplay}</span>
                    </div>
                  )}
                  {(g?.explanation ?? q.explanation) && (
                    <p className="leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                      {g?.explanation ?? q.explanation}
                    </p>
                  )}
                </JpSurface>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
