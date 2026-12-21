"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CourseTag,
  IconClock,
  IconScan,
  JpBadge,
  JpButton,
  JpEmptyState,
  JpProgressBar,
  JpSurface,
} from "@/components/jp/ui";
import { useJpPlatform } from "@/context/JpPlatformContext";
import { ToolPageHeader } from "./ToolPageHeader";
import { JLPT_LEVEL_COLORS, jlptToCourseId } from "./tool-utils";
import type { AnalysisResult, AnalyzedToken } from "@/lib/jp/engine";
import type { JlptLevel } from "@/lib/jp/db/types";

const SAMPLES: ReadonlyArray<{ id: string; label: string; levelHint: string; text: string }> = [
  {
    id: "cafe",
    label: "Morning Walk",
    levelHint: "N5–N4",
    text: "今朝は少し早く起きたので、駅の近くの静かな喫茶店へ行きました。温かいお茶を飲みながら、新しい本を三ページ読みました。とてもいい時間でした。",
  },
  {
    id: "diary",
    label: "Rainy Library",
    levelHint: "N4–N3",
    text: "午後から急に雨が降り出したため、予定を変更して図書館に残ることにしました。窓の外を眺めているうちに、難しい文法も少しずつ分かるようになってきた気がします。",
  },
  {
    id: "notice",
    label: "Facility Notice",
    levelHint: "N2–N1",
    text: "館内の空調設備点検に伴い、来週火曜日は閲覧室の利用を一部制限させていただきます。ご不便をおかけいたしますが、何卒ご理解とご協力のほどお願い申し上げます。",
  },
];

const LEVEL_ORDER: ReadonlyArray<JlptLevel | "unknown"> = [
  "N5",
  "N4",
  "N3",
  "N2",
  "N1",
  "unknown",
];

function tokenHighlightStyle(
  token: AnalyzedToken,
  showLevelColors: boolean,
  isSelected: boolean
): React.CSSProperties {
  if (!token.isWordLike) return {};
  if (isSelected) {
    return {
      backgroundColor: "var(--jp-blue-soft)",
      borderColor: "var(--jp-blue-hi)",
      color: "var(--jp-text)",
    };
  }
  if (!showLevelColors) {
    return {
      borderColor: token.isMatched ? "transparent" : "color-mix(in srgb, var(--jp-text-subtle) 35%, transparent)",
      color: "var(--jp-text)",
    };
  }
  if (token.jlptLevel) {
    const c = JLPT_LEVEL_COLORS[token.jlptLevel];
    return {
      backgroundColor: `color-mix(in srgb, ${c} 14%, transparent)`,
      borderColor: `color-mix(in srgb, ${c} 42%, transparent)`,
      color: "var(--jp-text)",
    };
  }
  return {
    backgroundColor: token.isMatched
      ? "color-mix(in srgb, var(--jp-text-muted) 10%, transparent)"
      : "transparent",
    borderColor: "var(--jp-border)",
    color: token.isMatched ? "var(--jp-text)" : "var(--jp-text-subtle)",
  };
}

export function AnalyzerClient() {
  const { jpHref, masteryMap, ensureReviewCard, reviewCards, hydrated } = useJpPlatform();

  const [text, setText] = useState(SAMPLES[0].text);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showLevelColors, setShowLevelColors] = useState(true);
  const [selectedTokenIndex, setSelectedTokenIndex] = useState<number | null>(null);
  const [queuedNotice, setQueuedNotice] = useState<string | null>(null);

  const masteredIds = useMemo(() => {
    const ids: string[] = [];
    for (const [id, rec] of Object.entries(masteryMap)) {
      if (rec.state === "mastered" || rec.state === "proficient") {
        ids.push(id);
      }
    }
    return ids;
  }, [masteryMap]);

  const runAnalysis = async (inputText: string) => {
    const trimmed = inputText.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    setSelectedTokenIndex(null);
    try {
      const res = await fetch("/api/jp/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: trimmed,
          masteredIds,
        }),
      });
      if (!res.ok) {
        throw new Error(`Analyzer request failed (${res.status}).`);
      }
      const json = (await res.json()) as { analysis?: AnalysisResult } & AnalysisResult;
      const analysis = json.analysis ?? json;
      setResult(analysis);
      const firstMatchIdx = analysis.tokens.findIndex((t) => t.isWordLike && t.isMatched);
      if (firstMatchIdx >= 0) setSelectedTokenIndex(firstMatchIdx);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reach analyzer API.");
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  const selectedToken =
    result && selectedTokenIndex !== null ? result.tokens[selectedTokenIndex] ?? null : null;

  const uniqueWordTokens = useMemo(() => {
    if (!result) return [];
    const seen = new Set<string>();
    const list: AnalyzedToken[] = [];
    for (const t of result.tokens) {
      if (!t.isWordLike) continue;
      const key = t.vocabId ?? t.lemma;
      if (!seen.has(key)) {
        seen.add(key);
        list.push(t);
      }
    }
    return list;
  }, [result]);

  const handleQueueToken = (token: AnalyzedToken) => {
    const entityId = token.vocabId ?? token.lemma;
    const cardId = `vocab:${entityId}:meaning`;
    ensureReviewCard(cardId, {
      targetId: entityId,
      targetType: "vocab",
      courseId: jlptToCourseId(token.jlptLevel),
      jlptLevel: token.jlptLevel,
      direction: "Vocab Reading",
    });
    setQueuedNotice(`Queued “${token.lemma}” for FSRS review.`);
    window.setTimeout(() => setQueuedNotice(null), 2400);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <ToolPageHeader
        eyebrow="Reading Tool"
        japaneseLabel="文章解析"
        title="Japanese Text Analyzer"
        description="Paste any Japanese paragraph to segment words with Intl.Segmenter('ja'), de-inflect conjugated verbs, compare against your mastered items, and inspect per-level vocabulary coverage."
      />

      {/* Input Area */}
      <JpSurface padding="md" className="mb-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="analyzer-textarea"
            className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: "var(--jp-text-subtle)" }}
          >
            Input Japanese Text
          </label>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
              Samples:
            </span>
            {SAMPLES.map((s) => (
              <JpButton
                key={s.id}
                size="sm"
                variant="secondary"
                onClick={() => {
                  setText(s.text);
                  void runAnalysis(s.text);
                }}
              >
                {s.label} ({s.levelHint})
              </JpButton>
            ))}
          </div>
        </div>

        <textarea
          id="analyzer-textarea"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          lang="ja"
          placeholder="ここに日本語の文章を貼り付けてください..."
          className="w-full rounded-[6px] border p-3.5 text-base leading-relaxed focus:outline-none focus:ring-2 focus:ring-[var(--jp-blue-hi)]"
          style={{
            backgroundColor: "var(--jp-surface-deep)",
            borderColor: "var(--jp-border)",
            color: "var(--jp-text)",
          }}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <JpButton
              variant="primary"
              size="md"
              disabled={loading || !text.trim()}
              onClick={() => runAnalysis(text)}
            >
              <IconScan className="h-4 w-4" />
              {loading ? "Analyzing..." : "Analyze Text"}
            </JpButton>
            <JpButton
              variant={showLevelColors ? "subtle" : "secondary"}
              size="sm"
              ariaPressed={showLevelColors}
              onClick={() => setShowLevelColors((v) => !v)}
            >
              N5–N1 Highlight: {showLevelColors ? "On" : "Off"}
            </JpButton>
          </div>
          <span className="font-mono text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
            {text.length} chars · {hydrated ? masteredIds.length : 0} proficient/mastered IDs sent
          </span>
        </div>
      </JpSurface>

      {/* Honest Heuristic Disclaimer */}
      <div
        className="mb-5 rounded-[8px] border px-4 py-2.5 text-xs leading-relaxed"
        style={{
          backgroundColor: "var(--jp-surface-deep)",
          borderColor: "var(--jp-border)",
          color: "var(--jp-text-muted)",
        }}
      >
        <strong style={{ color: "var(--jp-text)" }}>Heuristic disclaimer:</strong> JLPT difficulty
        estimation is heuristic only — based on the lowest OpenJLPT level covering ≥85% of
        classified unique tokens. It does not reflect official JLPT exam scoring or grammar
        complexity.
      </div>

      {queuedNotice && (
        <div
          className="mb-4 rounded-[6px] border px-3.5 py-2 text-xs font-medium"
          style={{
            backgroundColor: "var(--jp-success-soft)",
            borderColor: "color-mix(in srgb, var(--jp-success) 35%, transparent)",
            color: "var(--jp-success)",
          }}
          role="status"
        >
          {queuedNotice}
        </div>
      )}

      {error && (
        <JpEmptyState
          glyph="接続"
          title="Text analyzer API unavailable"
          description={`${error} Make sure POST /api/jp/analyze is running against data/processed/japanese.sqlite.`}
          action={
            <JpButton variant="secondary" size="sm" onClick={() => runAnalysis(text)}>
              Retry
            </JpButton>
          }
        />
      )}

      {!result && !loading && !error && (
        <JpEmptyState
          glyph="解析"
          title="Ready to analyze Japanese text"
          description="Paste text above or click one of the 3 original sample buttons to see interactive tokenized reading, JLPT level distribution, and known/unknown coverage."
        />
      )}

      {result && !error && (
        <div className="space-y-6">
          {/* Summary Stats Row */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <JpSurface padding="sm">
              <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                Heuristic Level
              </div>
              <div className="mt-1 flex items-center gap-2">
                {result.heuristicTextLevel.level ? (
                  <CourseTag courseId={jlptToCourseId(result.heuristicTextLevel.level)} />
                ) : (
                  <span className="text-lg font-semibold" style={{ color: "var(--jp-text-muted)" }}>
                    —
                  </span>
                )}
                <JpBadge tone="neutral">heuristic</JpBadge>
              </div>
              <p className="mt-1 text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                {result.heuristicTextLevel.cumulativeCoveragePct}% cumulative classified coverage
              </p>
            </JpSurface>

            <JpSurface padding="sm">
              <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                Known / Unknown Vocab
              </div>
              <div className="mt-1 flex items-baseline gap-1.5 font-mono text-xl font-semibold tabular-nums" style={{ color: "var(--jp-text)" }}>
                <span style={{ color: "var(--jp-success)" }}>{result.stats.knownUniqueVocabCount}</span>
                <span className="text-sm font-normal" style={{ color: "var(--jp-text-subtle)" }}>/</span>
                <span style={{ color: "var(--jp-warn)" }}>{result.stats.unknownUniqueVocabCount}</span>
              </div>
              <p className="mt-1 text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                {result.stats.vocabCoveragePct}% known coverage ({result.stats.uniqueVocabCount} unique)
              </p>
            </JpSurface>

            <JpSurface padding="sm">
              <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                Dictionary Match Rate
              </div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums" style={{ color: "var(--jp-blue-hi)" }}>
                {result.stats.dictionaryMatchPct}%
              </div>
              <p className="mt-1 text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                {result.stats.matchedUniqueVocabCount} of {result.stats.uniqueVocabCount} unique matched
              </p>
            </JpSurface>

            <JpSurface padding="sm">
              <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                Unique Kanji Coverage
              </div>
              <div className="mt-1 font-mono text-xl font-semibold tabular-nums" style={{ color: "var(--jp-text)" }}>
                {result.stats.kanjiCoveragePct}%
              </div>
              <p className="mt-1 text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                {result.stats.knownKanjiCount} known of {result.stats.uniqueKanjiCount} kanji
              </p>
            </JpSurface>
          </div>

          {/* Interactive Tokenized Text + Side Glossary */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-5">
              <JpSurface padding="lg">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2
                    className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
                    style={{ color: "var(--jp-text-subtle)" }}
                  >
                    Interactive Tokenized Text
                  </h2>
                  {showLevelColors && (
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
                      {(["N5", "N4", "N3", "N2", "N1"] as JlptLevel[]).map((lvl) => (
                        <span key={lvl} className="inline-flex items-center gap-1" style={{ color: "var(--jp-text-muted)" }}>
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: JLPT_LEVEL_COLORS[lvl] }}
                          />
                          {lvl}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-baseline gap-y-2 gap-x-1 leading-loose" lang="ja">
                  {result.tokens.map((token, idx) => {
                    if (!token.isWordLike) {
                      return (
                        <span key={`tok-${idx}`} className="text-lg whitespace-pre-wrap" style={{ color: "var(--jp-text-muted)" }}>
                          {token.surface}
                        </span>
                      );
                    }
                    const isSelected = selectedTokenIndex === idx;
                    return (
                      <button
                        key={`tok-${idx}`}
                        type="button"
                        onClick={() => setSelectedTokenIndex(idx)}
                        className="rounded-[5px] border px-1.5 py-0.5 text-lg transition-colors cursor-pointer hover:brightness-110"
                        style={tokenHighlightStyle(token, showLevelColors, isSelected)}
                      >
                        {token.surface}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-4 text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                  Click any highlighted token to inspect its lemma, reading, de-inflection chain,
                  and English gloss in the glossary panel.
                </p>
              </JpSurface>

              {/* Per-level Distribution Bars */}
              <JpSurface padding="md">
                <h2
                  className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: "var(--jp-text-subtle)" }}
                >
                  Per-Level Vocabulary Distribution
                </h2>
                <div className="space-y-3">
                  {LEVEL_ORDER.map((lvl) => {
                    const bucket = result.levelDistribution[lvl];
                    if (!bucket) return null;
                    const color =
                      lvl === "unknown" ? "var(--jp-text-subtle)" : JLPT_LEVEL_COLORS[lvl];
                    return (
                      <div key={lvl} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-medium" style={{ color: "var(--jp-text)" }}>
                            {lvl === "unknown" ? "General / Unclassified" : `JLPT ${lvl}`}
                          </span>
                          <span className="font-mono tabular-nums text-[11px]" style={{ color: "var(--jp-text-muted)" }}>
                            {bucket.uniqueCount} unique ({bucket.count} occ.) · {bucket.pct}%
                          </span>
                        </div>
                        <JpProgressBar value={bucket.pct} accentColor={color} size="sm" />
                      </div>
                    );
                  })}
                </div>
              </JpSurface>
            </div>

            {/* Sticky Side-Panel Glossary */}
            <aside className="lg:col-span-5 space-y-4">
              <JpSurface tone="sidebar" padding="md" className="lg:sticky lg:top-20">
                <h2
                  className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: "var(--jp-text-subtle)" }}
                >
                  Glossary Inspector
                </h2>

                {selectedToken ? (
                  <div className="space-y-3 border-b pb-4 mb-4" style={{ borderColor: "var(--jp-border)" }}>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="jp-font-mincho text-2xl font-semibold" style={{ color: "var(--jp-text)" }} lang="ja">
                          {selectedToken.lemma}
                        </div>
                        {selectedToken.surface !== selectedToken.lemma && (
                          <div className="text-xs" style={{ color: "var(--jp-text-subtle)" }} lang="ja">
                            In text: {selectedToken.surface}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedToken.jlptLevel && (
                          <CourseTag courseId={jlptToCourseId(selectedToken.jlptLevel)} compact />
                        )}
                        <JpBadge tone={selectedToken.isKnown ? "success" : "warn"}>
                          {selectedToken.isKnown ? "Known" : "Unknown"}
                        </JpBadge>
                      </div>
                    </div>

                    {selectedToken.reading && (
                      <div className="text-sm" style={{ color: "var(--jp-blue-hi)" }} lang="ja">
                        {selectedToken.reading}
                      </div>
                    )}

                    <p className="text-sm leading-relaxed" style={{ color: "var(--jp-text)" }}>
                      {selectedToken.glossEn || "No dictionary gloss matched for this token."}
                    </p>

                    {selectedToken.deinflectionChain.length > 0 && (
                      <div
                        className="rounded-[6px] border px-2.5 py-2 font-mono text-[11px]"
                        style={{
                          backgroundColor: "var(--jp-surface-deep)",
                          borderColor: "var(--jp-border)",
                          color: "var(--jp-text-muted)",
                        }}
                      >
                        De-inflection: {selectedToken.deinflectionChain.join(" → ")}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {selectedToken.vocabId && (
                        <JpButton
                          size="sm"
                          variant="secondary"
                          href={jpHref(`/dictionary/vocabulary/${encodeURIComponent(selectedToken.vocabId)}`)}
                        >
                          Full Entry →
                        </JpButton>
                      )}
                      <JpButton
                        size="sm"
                        variant={
                          reviewCards[`vocab:${selectedToken.vocabId ?? selectedToken.lemma}:meaning`]
                            ? "subtle"
                            : "primary"
                        }
                        onClick={() => handleQueueToken(selectedToken)}
                      >
                        <IconClock className="h-3.5 w-3.5" />
                        {reviewCards[`vocab:${selectedToken.vocabId ?? selectedToken.lemma}:meaning`]
                          ? "Queued"
                          : "Add to FSRS"}
                      </JpButton>
                    </div>
                  </div>
                ) : (
                  <p className="mb-4 text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                    Select a word in the text to inspect it here.
                  </p>
                )}

                <div className="font-mono text-[10px] uppercase tracking-wider mb-2" style={{ color: "var(--jp-text-subtle)" }}>
                  Unique Vocabulary ({uniqueWordTokens.length})
                </div>
                <ul className="max-h-72 space-y-1 overflow-y-auto pr-1">
                  {uniqueWordTokens.map((t, i) => (
                    <li key={`${t.vocabId ?? t.lemma}-${i}`}>
                      <button
                        type="button"
                        onClick={() => {
                          const idx = result.tokens.findIndex(
                            (x) => (x.vocabId ?? x.lemma) === (t.vocabId ?? t.lemma)
                          );
                          if (idx >= 0) setSelectedTokenIndex(idx);
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-[5px] px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-[var(--jp-surface-hover)] cursor-pointer"
                        style={{
                          backgroundColor:
                            selectedToken && (selectedToken.vocabId ?? selectedToken.lemma) === (t.vocabId ?? t.lemma)
                              ? "var(--jp-surface)"
                              : "transparent",
                        }}
                      >
                        <div className="min-w-0 truncate">
                          <span className="jp-font-mincho font-semibold mr-1.5" style={{ color: "var(--jp-text)" }} lang="ja">
                            {t.lemma}
                          </span>
                          <span style={{ color: "var(--jp-text-subtle)" }}>
                            {t.glossEn ? t.glossEn.slice(0, 32) : "unmatched"}
                          </span>
                        </div>
                        {t.jlptLevel && (
                          <span
                            className="shrink-0 font-mono text-[10px]"
                            style={{ color: JLPT_LEVEL_COLORS[t.jlptLevel] }}
                          >
                            {t.jlptLevel}
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </JpSurface>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
