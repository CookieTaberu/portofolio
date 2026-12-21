"use client";

import React, { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { useJpPlatform, type ReadingFontSize } from "@/context/JpPlatformContext";
import {
  JpBadge,
  JpButton,
  JpEmptyState,
  JpModalDrawer,
  JpSurface,
  RubyText,
  stripRuby,
  IconArrowLeft,
  IconSearch,
} from "@/components/jp/ui";
import { CourseHeader } from "./CourseHeader";
import {
  COURSE_THEMES,
  READING_FONT_CLASSES,
  asArray,
  fetchJpJson,
  type JlptCourseSlug,
} from "./course-meta";

type ReadingMode = "guided" | "independent" | "assessment";

interface ReadingSentence {
  plain?: string;
  japanese?: string;
  furigana?: string;
  translation?: string;
  english?: string;
  grammarNotes?: string[];
}

interface ReadingOption {
  id?: string;
  key?: string;
  optionKey?: string;
  option_key?: string;
  label?: string;
  labelFurigana?: string | null;
  text?: string;
  isCorrect?: boolean;
  is_correct?: boolean | number;
  feedback?: string | null;
}

interface ReadingQuestion {
  id: string;
  prompt: string;
  promptFurigana?: string | null;
  explanation?: string;
  options: ReadingOption[];
}

interface ReadingDetail {
  id: string;
  slug: string;
  title: string;
  titleFurigana?: string;
  title_furigana?: string;
  jlptLevel?: string;
  textType?: string;
  text_type?: string;
  characterCount?: number;
  estimatedMinutes?: number;
  bodyPlain?: string;
  body_plain?: string;
  bodyFurigana?: string;
  body_furigana?: string;
  translationEn?: string;
  translation_en?: string;
  sentences?: ReadingSentence[];
  grammarRefs?: string[];
  vocabRefs?: string[];
  questions?: ReadingQuestion[];
  validationStatus?: string;
  validation_status?: string;
}

interface DictLookupHit {
  id?: string;
  headword?: string;
  primaryReading?: string;
  reading?: string;
  primaryGlossEn?: string;
  meaning?: string;
  jlptLevel?: string | null;
  type?: string;
}

function segmentPlainJapanese(text: string): string[] {
  const clean = stripRuby(text);
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    try {
      const segmenter = new Intl.Segmenter("ja", { granularity: "word" });
      return Array.from(segmenter.segment(clean), (s) => s.segment);
    } catch {
      // fall through
    }
  }
  return clean.split("");
}

export function ReadingComprehensionClient({
  level,
  slug,
}: {
  level: JlptCourseSlug;
  slug: string;
}) {
  const {
    jpHref,
    showFurigana,
    toggleFurigana,
    readingFontSize,
    setReadingFontSize,
    recordExerciseAttempt,
  } = useJpPlatform();

  const theme = COURSE_THEMES[level];
  const [passage, setPassage] = useState<ReadingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [mode, setMode] = useState<ReadingMode>("guided");
  const [showTranslation, setShowTranslation] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [assessmentSubmitted, setAssessmentSubmitted] = useState(false);

  // Side-panel word lookup state
  const [lookupWord, setLookupWord] = useState<string | null>(null);
  const [lookupResults, setLookupResults] = useState<DictLookupHit[]>([]);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [mobileLookupOpen, setMobileLookupOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchJpJson<ReadingDetail>(
      `/api/jp/reading/${encodeURIComponent(slug)}`,
      controller.signal
    )
      .then((res) => {
        setPassage(res);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Could not load reading passage.");
        setLoading(false);
      });

    return () => controller.abort();
  }, [slug]);

  const handleModeChange = (next: ReadingMode) => {
    setMode(next);
    if (next === "assessment") {
      setShowTranslation(false);
      setShowBreakdown(false);
      setLookupWord(null);
      setMobileLookupOpen(false);
    } else if (next === "independent") {
      setShowTranslation(false);
    }
  };

  const handleWordClick = (rawToken: string) => {
    if (mode === "assessment" && !assessmentSubmitted) return;
    const token = rawToken.trim();
    if (!token || /^[。、！？「」『』（）・\s.,!?]+$/.test(token)) return;
    setLookupWord(token);
    setLookupLoading(true);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileLookupOpen(true);
    }

    fetchJpJson<{
      vocabulary?: DictLookupHit[];
      vocab?: DictLookupHit[];
      items?: DictLookupHit[];
      results?: DictLookupHit[];
    }>(`/api/jp/dictionary?q=${encodeURIComponent(token)}&type=vocab&pageSize=6`)
      .then((res) => {
        const hits = asArray<DictLookupHit>(
          res.vocabulary ?? res.vocab ?? res.items ?? res.results
        );
        setLookupResults(hits);
        setLookupLoading(false);
      })
      .catch(() => {
        setLookupResults([]);
        setLookupLoading(false);
      });
  };

  const handleOptionSelect = (question: ReadingQuestion, optIdx: number) => {
    if (mode === "assessment" && assessmentSubmitted) return;
    setAnswers((prev) => ({ ...prev, [question.id]: optIdx }));

    if (mode !== "assessment") {
      const opt = asArray(question.options)[optIdx];
      const isCorrect = Boolean(opt?.isCorrect || opt?.is_correct);
      recordExerciseAttempt({
        targetId: passage?.id,
        targetType: "reading",
        courseId: level,
        jlptLevel: theme.level,
        exerciseType: "reading_comprehension",
        dimension: "context",
        correct: isCorrect,
        prompt: question.prompt,
      });
    }
  };

  const handleSubmitAssessment = () => {
    if (!passage) return;
    setAssessmentSubmitted(true);
    for (const q of asArray<ReadingQuestion>(passage.questions)) {
      const chosenIdx = answers[q.id];
      const opts = asArray(q.options);
      const isCorrect =
        chosenIdx !== undefined && Boolean(opts[chosenIdx]?.isCorrect || opts[chosenIdx]?.is_correct);
      recordExerciseAttempt({
        targetId: passage.id,
        targetType: "reading",
        courseId: level,
        jlptLevel: theme.level,
        exerciseType: "reading_comprehension",
        dimension: "context",
        correct: isCorrect,
        prompt: q.prompt,
        expectedAnswer: opts.find((o) => o.isCorrect || o.is_correct)?.text ?? opts.find((o) => o.isCorrect || o.is_correct)?.label,
      });
    }
  };

  const bodyPlain = passage?.bodyPlain ?? passage?.body_plain ?? "";
  const bodyFurigana = passage?.bodyFurigana ?? passage?.body_furigana ?? bodyPlain;
  const translation = passage?.translationEn ?? passage?.translation_en ?? "";
  const sentences = asArray<ReadingSentence>(passage?.sentences);
  const questions = asArray<ReadingQuestion>(passage?.questions);

  const tokens = useMemo(() => segmentPlainJapanese(bodyPlain), [bodyPlain]);

  const effectiveShowFurigana =
    mode === "assessment" && !assessmentSubmitted ? false : showFurigana;
  const lookupAllowed = mode !== "assessment" || assessmentSubmitted;

  const scoreSummary = useMemo(() => {
    const correct = questions.filter((q) => {
      const idx = answers[q.id];
      if (idx === undefined) return false;
      const opt = asArray(q.options)[idx];
      return Boolean(opt?.isCorrect || opt?.is_correct);
    }).length;
    return { correct, total: questions.length };
  }, [questions, answers]);

  const renderLookupPanel = () => (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
        <IconSearch className="h-3.5 w-3.5" />
        <span>Inline Word Lookup</span>
      </div>
      {!lookupWord ? (
        <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
          Click any word in the passage to query the live JMdict dictionary without losing your place.
        </p>
      ) : lookupLoading ? (
        <p className="text-xs" style={{ color: "var(--jp-text-subtle)" }}>
          Looking up “<span lang="ja">{lookupWord}</span>”…
        </p>
      ) : lookupResults.length === 0 ? (
        <p className="text-xs" style={{ color: "var(--jp-text-subtle)" }}>
          No direct dictionary entry found for “<span lang="ja">{lookupWord}</span>”.
        </p>
      ) : (
        <div className="space-y-2.5">
          <div className="text-xs" style={{ color: "var(--jp-text-subtle)" }}>
            Matches for <strong className="text-[var(--jp-text)]" lang="ja">{lookupWord}</strong>
          </div>
          {lookupResults.map((hit, i) => (
            <div
              key={hit.id ?? i}
              className="rounded-[6px] border p-2.5 text-xs space-y-1"
              style={{ borderColor: "var(--jp-border)", backgroundColor: "var(--jp-surface-deep)" }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="jp-font-mincho text-sm font-semibold" style={{ color: "var(--jp-text)" }} lang="ja">
                  {hit.headword ?? lookupWord}
                </span>
                {hit.jlptLevel && <JpBadge tone="neutral" mono>{hit.jlptLevel}</JpBadge>}
              </div>
              <div className="text-[11px]" style={{ color: "var(--jp-text-subtle)" }} lang="ja">
                {hit.primaryReading ?? hit.reading}
              </div>
              <div style={{ color: "var(--jp-text-muted)" }}>
                {hit.primaryGlossEn ?? hit.meaning}
              </div>
              {hit.id && (
                <Link
                  href={jpHref(`/dictionary/vocabulary/${encodeURIComponent(hit.id)}`)}
                  className="inline-block text-[10px] underline pt-0.5"
                  style={{ color: "var(--jp-blue-hi)" }}
                >
                  Open full entry
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <CourseHeader
        level={level}
        activeTab="reading"
        title={passage?.title ?? "Reading Comprehension"}
        hideSubNav
        rightSlot={
          <JpButton variant="ghost" size="sm" href={jpHref(`/learn/${level}/reading`)}>
            <IconArrowLeft className="h-3.5 w-3.5" />
            <span>All Passages</span>
          </JpButton>
        }
      />

      {error && (
        <JpEmptyState glyph="読解" title="Passage not found" description={error} />
      )}

      {!error && loading && (
        <div className="py-16 text-center text-sm" style={{ color: "var(--jp-text-subtle)" }}>
          Loading passage…
        </div>
      )}

      {!error && !loading && passage && (
        <div className="space-y-6">
          {/* Calm reader control bar */}
          <JpSurface padding="sm" className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["guided", "independent", "assessment"] as const).map((m) => (
                <JpButton
                  key={m}
                  variant={mode === m ? "subtle" : "ghost"}
                  size="sm"
                  onClick={() => handleModeChange(m)}
                  ariaPressed={mode === m}
                >
                  {m === "guided" ? "Guided" : m === "independent" ? "Independent" : "Assessment"}
                </JpButton>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {lookupAllowed && (
                <JpButton variant="ghost" size="sm" onClick={toggleFurigana}>
                  Furigana: {showFurigana ? "On" : "Off"}
                </JpButton>
              )}
              <div className="flex items-center gap-1 rounded-[6px] border px-1.5 py-0.5" style={{ borderColor: "var(--jp-border)" }}>
                {(["sm", "md", "lg", "xl"] as ReadingFontSize[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setReadingFontSize(sz)}
                    className="px-1.5 py-0.5 font-mono text-[11px] uppercase rounded-[4px] cursor-pointer"
                    style={{
                      backgroundColor: readingFontSize === sz ? "var(--jp-blue-soft)" : "transparent",
                      color: readingFontSize === sz ? "var(--jp-blue-hi)" : "var(--jp-text-subtle)",
                    }}
                  >
                    {sz}
                  </button>
                ))}
              </div>
              <JpBadge tone="warn" mono>
                {passage.validationStatus ?? passage.validation_status ?? "draft_original"}
              </JpBadge>
            </div>
          </JpSurface>

          {/* Main Reader + Lookup Split */}
          <div className={`grid grid-cols-1 gap-6 ${lookupAllowed ? "lg:grid-cols-12" : ""}`}>
            <div className={lookupAllowed ? "lg:col-span-8 space-y-6" : "space-y-6"}>
              <JpSurface padding="lg" tone="notebook" as="article" className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                  <span className="font-mono uppercase">
                    {passage.textType ?? passage.text_type ?? "passage"} · {theme.level}
                  </span>
                  {mode === "assessment" && !assessmentSubmitted && (
                    <JpBadge tone="pink">Hints & lookups disabled until submit</JpBadge>
                  )}
                </div>

                {/* Passage text */}
                <div
                  className={`jp-prose jp-font-mincho whitespace-pre-line ${READING_FONT_CLASSES[readingFontSize]}`}
                  style={{ color: "var(--jp-text)" }}
                  lang="ja"
                >
                  {lookupAllowed && !effectiveShowFurigana ? (
                    tokens.map((tok, idx) => {
                      const isPunct = /^[。、！？「」『』（）・\s.,!?\n]+$/.test(tok);
                      if (isPunct) return <React.Fragment key={idx}>{tok}</React.Fragment>;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleWordClick(tok)}
                          className="inline rounded-[3px] px-0.5 transition-colors cursor-pointer hover:bg-[var(--jp-blue-soft)]"
                        >
                          {tok}
                        </button>
                      );
                    })
                  ) : (
                    <RubyText text={bodyFurigana} showFurigana={effectiveShowFurigana} />
                  )}
                </div>

                {/* Interactive quick lookup chips when furigana is enabled */}
                {lookupAllowed && effectiveShowFurigana && (
                  <div className="border-t pt-3 space-y-2" style={{ borderColor: "var(--jp-border)" }}>
                    <span className="text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                      Tap any word below to look it up in JMdict without turning off furigana:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {Array.from(
                        new Set(
                          tokens.filter((t) => t.trim().length > 0 && !/^[。、！？「」『』（）・\s.,!?\n]+$/.test(t))
                        )
                      )
                        .slice(0, 42)
                        .map((tok, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => handleWordClick(tok)}
                            className="rounded-[4px] border px-1.5 py-0.5 text-xs cursor-pointer hover:border-[var(--jp-blue-hi)]"
                            style={{
                              borderColor: lookupWord === tok ? "var(--jp-blue-hi)" : "var(--jp-border)",
                              backgroundColor: lookupWord === tok ? "var(--jp-blue-soft)" : "transparent",
                              color: "var(--jp-text-muted)",
                            }}
                            lang="ja"
                          >
                            {tok}
                          </button>
                        ))}
                    </div>
                  </div>
                )}

                {/* Guided mode toggles: Translation & Sentence breakdown */}
                {lookupAllowed && (
                  <div className="flex flex-wrap items-center gap-2 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
                    {translation && (
                      <JpButton
                        variant={showTranslation ? "subtle" : "secondary"}
                        size="sm"
                        onClick={() => setShowTranslation((v) => !v)}
                      >
                        {showTranslation ? "Hide Translation" : "Show Translation"}
                      </JpButton>
                    )}
                    {mode === "guided" && sentences.length > 0 && (
                      <JpButton
                        variant={showBreakdown ? "subtle" : "secondary"}
                        size="sm"
                        onClick={() => setShowBreakdown((v) => !v)}
                      >
                        {showBreakdown ? "Hide Sentence Breakdown" : "Sentence Breakdown"}
                      </JpButton>
                    )}
                  </div>
                )}

                {lookupAllowed && showTranslation && translation && (
                  <div
                    className="rounded-[6px] border p-4 text-sm leading-relaxed"
                    style={{
                      backgroundColor: "var(--jp-surface-deep)",
                      borderColor: "var(--jp-border)",
                      color: "var(--jp-text-muted)",
                    }}
                  >
                    {translation}
                  </div>
                )}

                {mode === "guided" && showBreakdown && sentences.length > 0 && (
                  <div className="space-y-3 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
                    {sentences.map((s, i) => (
                      <div key={i} className="border-l-2 pl-3.5 text-xs space-y-1" style={{ borderColor: theme.accentVar }}>
                        <div className="text-sm" style={{ color: "var(--jp-text)" }}>
                          <RubyText text={s.furigana ?? s.japanese ?? s.plain ?? ""} />
                        </div>
                        <div style={{ color: "var(--jp-text-muted)" }}>
                          {s.translation ?? s.english}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </JpSurface>

              {/* Comprehension Questions */}
              {questions.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-semibold" style={{ color: "var(--jp-text)" }}>
                      Comprehension Questions
                    </h2>
                    {mode === "assessment" && assessmentSubmitted && (
                      <JpBadge tone="blue" mono>
                        Score: {scoreSummary.correct}/{scoreSummary.total}
                      </JpBadge>
                    )}
                  </div>

                  {questions.map((q, qIdx) => {
                    const chosen = answers[q.id];
                    const showFeedback =
                      (mode !== "assessment" && chosen !== undefined) || assessmentSubmitted;
                    const opts = asArray(q.options);
                    return (
                      <JpSurface key={q.id} padding="md" className="space-y-3">
                        <div className="text-sm font-medium leading-relaxed" style={{ color: "var(--jp-text)" }}>
                          <span className="font-mono text-xs mr-2" style={{ color: theme.accentVar }}>
                            Q{qIdx + 1}
                          </span>
                          <RubyText
                            text={q.promptFurigana && effectiveShowFurigana ? q.promptFurigana : q.prompt}
                            showFurigana={effectiveShowFurigana}
                          />
                        </div>
                        <div className="grid grid-cols-1 gap-2">
                          {opts.map((opt, oIdx) => {
                            const isPicked = chosen === oIdx;
                            const isRight = Boolean(opt.isCorrect || opt.is_correct);
                            let borderColor = "var(--jp-border)";
                            let bg = "var(--jp-surface-deep)";
                            if (showFeedback) {
                              if (isRight) {
                                borderColor = "var(--jp-success)";
                                bg = "var(--jp-success-soft)";
                              } else if (isPicked) {
                                borderColor = "var(--jp-error)";
                                bg = "var(--jp-error-soft)";
                              }
                            } else if (isPicked) {
                              borderColor = "var(--jp-blue-hi)";
                              bg = "var(--jp-blue-soft)";
                            }
                            return (
                              <button
                                key={opt.id ?? oIdx}
                                type="button"
                                onClick={() => handleOptionSelect(q, oIdx)}
                                className="flex min-h-[44px] items-center gap-3 rounded-[6px] border px-3.5 py-2 text-left text-xs transition-colors cursor-pointer sm:text-sm"
                                style={{ borderColor, backgroundColor: bg, color: "var(--jp-text)" }}
                              >
                                <span className="font-mono text-[11px] opacity-70">
                                  {opt.key ?? opt.optionKey ?? opt.option_key ?? String.fromCharCode(65 + oIdx)}
                                </span>
                                <span>
                                  <RubyText
                                    text={opt.label ?? opt.text ?? ""}
                                    showFurigana={effectiveShowFurigana}
                                  />
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        {showFeedback && q.explanation && (
                          <p className="text-xs leading-relaxed pt-1" style={{ color: "var(--jp-text-muted)" }}>
                            {q.explanation}
                          </p>
                        )}
                      </JpSurface>
                    );
                  })}

                  {mode === "assessment" && !assessmentSubmitted && (
                    <div className="flex justify-end">
                      <JpButton variant="primary" size="lg" onClick={handleSubmitAssessment}>
                        Submit Assessment
                      </JpButton>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right inline JMdict Lookup Panel (Desktop) */}
            {lookupAllowed && (
              <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-20 self-start">
                <JpSurface padding="md" tone="sidebar">
                  {renderLookupPanel()}
                </JpSurface>
              </aside>
            )}
          </div>
        </div>
      )}

      {/* Mobile Lookup Drawer */}
      <JpModalDrawer
        open={mobileLookupOpen && lookupAllowed}
        onClose={() => setMobileLookupOpen(false)}
        title="Dictionary Lookup"
        side="bottom"
      >
        <div className="p-4">{renderLookupPanel()}</div>
      </JpModalDrawer>
    </div>
  );
}
