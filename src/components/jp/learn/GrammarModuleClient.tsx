"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useJpPlatform } from "@/context/JpPlatformContext";
import {
  JpBadge,
  JpButton,
  JpEmptyState,
  JpSurface,
  MasteryBadge,
  RubyText,
  IconSearch,
} from "@/components/jp/ui";
import { CourseHeader } from "./CourseHeader";
import {
  COURSE_THEMES,
  asArray,
  fetchJpJson,
  getMasteryState,
  type JlptCourseSlug,
} from "./course-meta";
import type { GrammarDetailDTO, GrammarSummaryDTO } from "@/lib/jp/db/types";

interface ComparisonContrastRow {
  aspect?: string;
  dimension?: string;
  values?: Record<string, string>;
  notes?: string;
}

interface ComparisonExampleRow {
  pattern?: string;
  japanese?: string;
  furigana?: string;
  english?: string;
  note?: string;
}

interface ComparisonQuizOption {
  key?: string;
  label?: string;
  text?: string;
  isCorrect?: boolean;
}

interface ComparisonQuizRow {
  id?: string;
  prompt: string;
  options: Array<string | ComparisonQuizOption>;
  correctIndex?: number;
  answer?: string;
  explanation?: string;
}

interface ComparisonRow {
  id: string;
  slug: string;
  title: string;
  jlptLevel?: string;
  jlpt_level?: string;
  patternLabels?: string[];
  pattern_labels?: string[];
  summary: string;
  coreContrast?: ComparisonContrastRow[];
  core_contrast?: ComparisonContrastRow[];
  decisionRules?: string[];
  decision_rules?: string[];
  examples?: ComparisonExampleRow[];
  commonMistakes?: string[];
  miniQuiz?: ComparisonQuizRow[];
}

interface GrammarListResponse {
  items?: GrammarSummaryDTO[];
  grammar?: GrammarSummaryDTO[];
  comparisons?: ComparisonRow[];
}

export function GrammarModuleClient({ level }: { level: JlptCourseSlug }) {
  const { masteryMap, ensureReviewCard, reviewCards } = useJpPlatform();
  const theme = COURSE_THEMES[level];

  const [tab, setTab] = useState<"patterns" | "comparisons">("patterns");
  const [patterns, setPatterns] = useState<GrammarSummaryDTO[]>([]);
  const [comparisons, setComparisons] = useState<ComparisonRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<GrammarDetailDTO | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [selectedCompSlug, setSelectedCompSlug] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchJpJson<GrammarListResponse | GrammarSummaryDTO[]>(
      `/api/jp/grammar?level=${theme.level}`,
      controller.signal
    )
      .then((res) => {
        const list = Array.isArray(res)
          ? res
          : asArray<GrammarSummaryDTO>(res.items ?? res.grammar);
        const comps = Array.isArray(res) ? [] : asArray<ComparisonRow>(res.comparisons);
        setPatterns(list);
        setComparisons(comps);
        setSelectedId((prev) => prev ?? list[0]?.id ?? null);
        setSelectedCompSlug((prev) => prev ?? comps[0]?.slug ?? null);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if ((err as { name?: string })?.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Could not load grammar.");
        setLoading(false);
      });

    return () => controller.abort();
  }, [theme.level]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    const controller = new AbortController();
    setDetailLoading(true);

    fetchJpJson<GrammarDetailDTO>(
      `/api/jp/grammar/${encodeURIComponent(selectedId)}`,
      controller.signal
    )
      .then((res) => {
        setDetail(res);
        setDetailLoading(false);
      })
      .catch(() => {
        setDetail(null);
        setDetailLoading(false);
      });

    return () => controller.abort();
  }, [selectedId]);

  const filteredPatterns = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return patterns;
    return patterns.filter(
      (p) =>
        p.pattern.toLowerCase().includes(q) ||
        p.shortMeaning.toLowerCase().includes(q) ||
        (p.reading ?? "").toLowerCase().includes(q)
    );
  }, [patterns, query]);

  const activeComparison = useMemo(
    () => comparisons.find((c) => c.slug === selectedCompSlug) ?? comparisons[0] ?? null,
    [comparisons, selectedCompSlug]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <CourseHeader
        level={level}
        activeTab="grammar"
        title={`${theme.title} Grammar & Comparisons`}
        subtitle="Structured formation rules, usage nuance, Tatoeba examples, and dedicated contrast lessons."
        rightSlot={
          <div className="flex items-center gap-1 rounded-[6px] border p-0.5" style={{ borderColor: "var(--jp-border)", backgroundColor: "var(--jp-sidebar)" }}>
            <JpButton
              variant={tab === "patterns" ? "subtle" : "ghost"}
              size="sm"
              onClick={() => setTab("patterns")}
            >
              Patterns ({patterns.length})
            </JpButton>
            <JpButton
              variant={tab === "comparisons" ? "subtle" : "ghost"}
              size="sm"
              onClick={() => setTab("comparisons")}
            >
              Comparisons ({comparisons.length || 8})
            </JpButton>
          </div>
        }
      />

      {error && <JpEmptyState glyph="文法" title="Could not load grammar" description={error} />}

      {!error && loading && (
        <div className="py-16 text-center text-sm" style={{ color: "var(--jp-text-subtle)" }}>
          Loading grammar catalog…
        </div>
      )}

      {!error && !loading && tab === "patterns" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left catalog */}
          <div className="lg:col-span-4 space-y-3">
            <div className="relative">
              <span
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
                style={{ color: "var(--jp-text-subtle)" }}
              >
                <IconSearch className="h-4 w-4" />
              </span>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter grammar patterns…"
                className="min-h-[40px] w-full rounded-[6px] border pl-9 pr-3 text-sm"
                style={{
                  backgroundColor: "var(--jp-surface-deep)",
                  borderColor: "var(--jp-border)",
                  color: "var(--jp-text)",
                }}
              />
            </div>

            <JpSurface padding="none" className="max-h-[68vh] overflow-y-auto divide-y">
              {filteredPatterns.length === 0 ? (
                <div className="p-6 text-center text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                  No grammar patterns match your filter.
                </div>
              ) : (
                filteredPatterns.map((p) => {
                  const active = selectedId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedId(p.id)}
                      className="flex w-full items-start justify-between gap-2 px-3.5 py-3 text-left transition-colors cursor-pointer hover:bg-[var(--jp-surface-hover)]"
                      style={{ backgroundColor: active ? "var(--jp-blue-soft)" : undefined }}
                    >
                      <div className="min-w-0">
                        <div className="jp-font-mincho text-sm font-semibold" style={{ color: "var(--jp-text)" }} lang="ja">
                          {p.pattern}
                        </div>
                        <div className="mt-0.5 line-clamp-1 text-xs" style={{ color: "var(--jp-text-muted)" }}>
                          {p.shortMeaning}
                        </div>
                      </div>
                      <MasteryBadge state={getMasteryState(masteryMap, p.id)} compact />
                    </button>
                  );
                })
              )}
            </JpSurface>
          </div>

          {/* Right structured article */}
          <div className="lg:col-span-8">
            <JpSurface padding="lg" as="article" className="space-y-5">
              {detailLoading || !detail ? (
                <div className="py-12 text-center text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                  Select a grammar pattern to read its article.
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4" style={{ borderColor: "var(--jp-border)" }}>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <JpBadge tone="blue" mono>{detail.jlptLevel}</JpBadge>
                        {detail.category && <JpBadge tone="neutral">{detail.category}</JpBadge>}
                        {detail.registerNote && <JpBadge tone="pink">{detail.registerNote}</JpBadge>}
                        <MasteryBadge state={getMasteryState(masteryMap, detail.id)} compact />
                      </div>
                      <h2 className="jp-font-mincho text-3xl font-semibold" style={{ color: "var(--jp-text)" }} lang="ja">
                        {detail.pattern}
                      </h2>
                      <p className="mt-1 text-sm" style={{ color: "var(--jp-text-muted)" }}>
                        {detail.shortMeaning}
                      </p>
                    </div>
                    <JpButton
                      variant={reviewCards[`${detail.id}:context`] ? "secondary" : "primary"}
                      size="sm"
                      onClick={() =>
                        ensureReviewCard(`${detail.id}:context`, {
                          targetId: detail.id,
                          targetType: "grammar",
                          courseId: level,
                          jlptLevel: detail.jlptLevel,
                          direction: "context",
                        })
                      }
                    >
                      {reviewCards[`${detail.id}:context`] ? "In FSRS Queue" : "Add to FSRS"}
                    </JpButton>
                  </div>

                  {/* Distinct formula callout box */}
                  {asArray(detail.formations).length > 0 && (
                    <div
                      className="rounded-[8px] border-l-4 border px-4 py-3.5 space-y-2"
                      style={{
                        backgroundColor: "var(--jp-surface-deep)",
                        borderColor: "var(--jp-border)",
                        borderLeftColor: theme.accentVar,
                      }}
                    >
                      <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                        Formation Formula
                      </div>
                      {detail.formations.map((f, i) => (
                        <div key={i} className="text-sm flex flex-wrap items-baseline gap-2">
                          <span className="font-mono text-xs font-semibold" style={{ color: "var(--jp-blue-hi)" }}>
                            {f.structure}
                          </span>
                          {f.exampleForm && (
                            <span className="text-xs" style={{ color: "var(--jp-text-muted)" }} lang="ja">
                              → {f.exampleForm}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Explanation & Nuance */}
                  <div className="space-y-2.5 text-sm leading-relaxed" style={{ color: "var(--jp-text)" }}>
                    <h3 className="font-mono text-[11px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                      Usage Notes
                    </h3>
                    <p>{detail.explanationEn}</p>
                    {detail.nuanceNotes && (
                      <p className="text-xs" style={{ color: "var(--jp-text-muted)" }}>
                        Nuance: {detail.nuanceNotes}
                      </p>
                    )}
                  </div>

                  {/* Examples */}
                  {asArray(detail.examples).length > 0 && (
                    <div className="space-y-3 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
                      <h3 className="font-mono text-[11px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                        Examples
                      </h3>
                      <div className="space-y-3">
                        {detail.examples.map((ex) => (
                          <div
                            key={ex.id}
                            className="border-l-2 pl-3.5 space-y-0.5"
                            style={{ borderColor: "var(--jp-border-strong)" }}
                          >
                            <div className="text-sm" style={{ color: "var(--jp-text)" }}>
                              <RubyText text={ex.furiganaText ?? ex.japaneseText} />
                            </div>
                            <div className="text-xs" style={{ color: "var(--jp-text-muted)" }}>
                              {ex.englishText}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Common mistakes */}
                  {asArray(detail.commonMistakes).length > 0 && (
                    <div
                      className="rounded-[6px] border px-4 py-3 space-y-1.5 text-xs"
                      style={{
                        borderColor: "color-mix(in srgb, var(--jp-warn) 34%, transparent)",
                        backgroundColor: "var(--jp-warn-soft)",
                        color: "var(--jp-text)",
                      }}
                    >
                      <div className="font-semibold" style={{ color: "var(--jp-warn)" }}>
                        Common Mistakes to Watch For
                      </div>
                      <ul className="list-disc pl-4 space-y-1">
                        {detail.commonMistakes.map((m, i) => (
                          <li key={i}>{m}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </JpSurface>
          </div>
        </div>
      )}

      {/* Prominent Comparisons Tab */}
      {!error && !loading && tab === "comparisons" && (
        comparisons.length === 0 ? (
          <JpEmptyState
            glyph="比較"
            title="Grammar comparisons unavailable"
            description="No comparison lessons were returned by the API."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-4 space-y-2">
              {comparisons.map((c) => {
                const active = activeComparison?.slug === c.slug;
                const lvl = c.jlptLevel ?? c.jlpt_level;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCompSlug(c.slug)}
                    className="w-full rounded-[8px] border p-3.5 text-left transition-colors cursor-pointer hover:border-[var(--jp-border-strong)]"
                    style={{
                      backgroundColor: active ? "var(--jp-blue-soft)" : "var(--jp-surface)",
                      borderColor: active ? theme.accentVar : "var(--jp-border)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="jp-font-mincho text-sm font-semibold" style={{ color: "var(--jp-text)" }} lang="ja">
                        {c.title}
                      </span>
                      {lvl && <JpBadge tone="neutral" mono>{lvl}</JpBadge>}
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs" style={{ color: "var(--jp-text-muted)" }}>
                      {c.summary}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8">
              {activeComparison && (
                <JpSurface padding="lg" as="article" className="space-y-6">
                  <div className="border-b pb-4" style={{ borderColor: "var(--jp-border)" }}>
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <JpBadge tone="pink">Grammar Comparison</JpBadge>
                      {(activeComparison.jlptLevel ?? activeComparison.jlpt_level) && (
                        <JpBadge tone="neutral" mono>
                          {activeComparison.jlptLevel ?? activeComparison.jlpt_level}
                        </JpBadge>
                      )}
                    </div>
                    <h2 className="jp-font-mincho text-2xl font-semibold" style={{ color: "var(--jp-text)" }} lang="ja">
                      {activeComparison.title}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                      {activeComparison.summary}
                    </p>
                  </div>

                  {/* Contrast table */}
                  {(() => {
                    const rows = asArray(activeComparison.coreContrast ?? activeComparison.core_contrast);
                    const labels = asArray<string>(
                      activeComparison.patternLabels ?? activeComparison.pattern_labels
                    );
                    if (rows.length === 0) return null;
                    const colKeys =
                      labels.length > 0
                        ? labels
                        : rows[0]?.values
                          ? Object.keys(rows[0].values)
                          : [];
                    return (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs border-collapse">
                          <thead>
                            <tr className="border-b" style={{ borderColor: "var(--jp-border)" }}>
                              <th className="py-2 pr-3 text-left font-mono uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                                Aspect
                              </th>
                              {colKeys.map((k) => (
                                <th key={k} className="py-2 px-3 text-left jp-font-mincho text-sm" style={{ color: "var(--jp-blue-hi)" }} lang="ja">
                                  {k}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y" style={{ borderColor: "var(--jp-border)" }}>
                            {rows.map((row, rIdx) => (
                              <tr key={rIdx}>
                                <td className="py-2.5 pr-3 font-medium" style={{ color: "var(--jp-text)" }}>
                                  {row.aspect ?? row.dimension ?? `Contrast ${rIdx + 1}`}
                                </td>
                                {colKeys.map((k) => (
                                  <td key={k} className="py-2.5 px-3 leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                                    {row.values?.[k] ?? "—"}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  })()}

                  {/* Decision Rules */}
                  {asArray(activeComparison.decisionRules ?? activeComparison.decision_rules).length > 0 && (
                    <div className="space-y-2">
                      <h3 className="font-mono text-[11px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                        Quick Decision Rules
                      </h3>
                      <ul className="space-y-1.5 text-xs leading-relaxed" style={{ color: "var(--jp-text)" }}>
                        {asArray<string>(activeComparison.decisionRules ?? activeComparison.decision_rules).map((r, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: theme.accentVar }} />
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Paired Examples */}
                  {asArray(activeComparison.examples).length > 0 && (
                    <div className="space-y-2.5 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
                      <h3 className="font-mono text-[11px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                        Contrast Examples
                      </h3>
                      {asArray(activeComparison.examples).map((ex, i) => (
                        <div
                          key={i}
                          className="rounded-[6px] border p-3 text-xs space-y-1"
                          style={{ borderColor: "var(--jp-border)", backgroundColor: "var(--jp-surface-deep)" }}
                        >
                          {ex.pattern && <JpBadge tone="blue" mono>{ex.pattern}</JpBadge>}
                          <div className="text-sm pt-0.5" style={{ color: "var(--jp-text)" }}>
                            <RubyText text={ex.furigana ?? ex.japanese ?? ""} />
                          </div>
                          {ex.english && <div style={{ color: "var(--jp-text-muted)" }}>{ex.english}</div>}
                          {ex.note && <div style={{ color: "var(--jp-text-subtle)" }}>{ex.note}</div>}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Mini Quiz */}
                  {asArray(activeComparison.miniQuiz).length > 0 && (
                    <div className="space-y-4 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
                      <h3 className="font-mono text-[11px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                        Mini Quiz
                      </h3>
                      {asArray(activeComparison.miniQuiz).map((q, qIdx) => {
                        const qKey = `${activeComparison.slug}:${qIdx}`;
                        const chosen = quizAnswers[qKey];
                        const hasAnswered = chosen !== undefined;
                        const correctIdx =
                          typeof q.correctIndex === "number"
                            ? q.correctIndex
                            : asArray(q.options).findIndex(
                                (o) =>
                                  (typeof o === "object" && o.isCorrect) ||
                                  (typeof o === "string" ? o === q.answer : o.text === q.answer)
                              );
                        return (
                          <div key={qKey} className="space-y-2 rounded-[6px] border p-3.5" style={{ borderColor: "var(--jp-border)" }}>
                            <div className="text-sm font-medium" style={{ color: "var(--jp-text)" }}>
                              <RubyText text={q.prompt} />
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {asArray(q.options).map((opt, oIdx) => {
                                const text = typeof opt === "string" ? opt : (opt.text ?? opt.label ?? "");
                                const isPicked = chosen === oIdx;
                                const isRight = oIdx === correctIdx;
                                let tone: "secondary" | "subtle" | "danger" = "secondary";
                                if (hasAnswered) {
                                  if (isRight) tone = "subtle";
                                  else if (isPicked) tone = "danger";
                                }
                                return (
                                  <JpButton
                                    key={oIdx}
                                    variant={tone}
                                    size="sm"
                                    onClick={() => setQuizAnswers((prev) => ({ ...prev, [qKey]: oIdx }))}
                                  >
                                    {text}
                                  </JpButton>
                                );
                              })}
                            </div>
                            {hasAnswered && (
                              <p
                                className="text-xs leading-relaxed"
                                style={{
                                  color: chosen === correctIdx ? "var(--jp-success)" : "var(--jp-error)",
                                }}
                              >
                                {chosen === correctIdx ? "Correct. " : "Not quite. "}
                                {q.explanation}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </JpSurface>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}
