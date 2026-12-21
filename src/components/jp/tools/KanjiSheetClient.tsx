"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CourseTag,
  IconBookmark,
  IconClock,
  JpBadge,
  JpButton,
  JpEmptyState,
  JpSurface,
} from "@/components/jp/ui";
import { KanjiStrokeViewer } from "@/components/jp/kanji/KanjiStrokeViewer";
import { useJpPlatform } from "@/context/JpPlatformContext";
import { ToolPageHeader } from "./ToolPageHeader";
import { jlptToCourseId } from "./tool-utils";
import type { ComponentTreeNode, HistoricalJlpt4Level, JlptLevel, StrokePath } from "@/lib/jp/db/types";

interface KanjiReadingItem {
  reading: string;
  romaji?: string | null;
  isPrimary?: boolean;
  isCommon?: boolean;
}

interface SimilarKanjiItem {
  character: string;
  primaryMeaningEn?: string | null;
  strokeCount?: number;
  jlptLevel?: JlptLevel | null;
}

interface KanjiApiPayload {
  id: string;
  character: string;
  unicodeHex?: string;
  jlptLevel: JlptLevel | null;
  historicalJlpt4Level?: HistoricalJlpt4Level | null;
  historical_jlpt_4level?: HistoricalJlpt4Level | null;
  isSupplementary?: boolean;
  strokeCount: number;
  grade: number | null;
  frequencyRank: number | null;
  classicalRadicalNumber: number | null;
  classicalRadicalChar: string | null;
  mnemonicHint?: string | null;
  primaryOnReading?: string | null;
  primaryKunReading?: string | null;
  primaryMeaningEn?: string | null;
  readings?: {
    on?: KanjiReadingItem[];
    kun?: KanjiReadingItem[];
    nanori?: KanjiReadingItem[];
  };
  meanings?: Array<{
    language: string;
    meaning: string;
    isPrimary?: boolean;
  }>;
  components?: Array<{
    componentChar: string;
    radicalId?: string | null;
    componentKind: string;
    isFormalRadical: boolean;
    isPrimaryRadical?: boolean;
    position?: string | null;
    kanjivgElement?: string | null;
  }>;
  strokeData?: {
    available: boolean;
    viewBox?: string;
    strokes?: StrokePath[];
    componentTree?: ComponentTreeNode | null;
  } | null;
  strokeAsset?: {
    viewBox?: string;
    strokes?: StrokePath[];
    componentTree?: ComponentTreeNode | null;
  } | null;
  linkedVocabulary?: Array<{
    id: string;
    headword: string;
    primaryReading: string;
    primaryGlossEn: string;
    jlptLevel: JlptLevel | null;
    isJlptCore?: boolean;
  }>;
  relatedVocab?: Array<{
    id: string;
    headword: string;
    primaryReading: string;
    primaryGlossEn: string;
    jlptLevel: JlptLevel | null;
    isJlptCore?: boolean;
  }>;
  similarKanji?:
    | {
        sameRadical?: SimilarKanjiItem[];
        sameStrokeCount?: SimilarKanjiItem[];
      }
    | SimilarKanjiItem[];
}

export function KanjiSheetClient({ rawId }: { rawId: string }) {
  const decoded = decodeURIComponent(rawId);
  const { jpHref, isBookmarked, toggleBookmark, ensureReviewCard, reviewCards, hydrated } =
    useJpPlatform();

  const [data, setData] = useState<KanjiApiPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showRareReadings, setShowRareReadings] = useState(false);
  const [queuedNotice, setQueuedNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(`/api/jp/kanji/${encodeURIComponent(decoded)}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error(`Kanji entry not found (${res.status}).`);
        const json = (await res.json()) as { kanji?: KanjiApiPayload } & KanjiApiPayload;
        if (!cancelled) setData(json.kanji ?? json);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load kanji.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [decoded]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        <ToolPageHeader
          eyebrow="Kanji Study Sheet"
          japaneseLabel="漢字"
          title={decoded}
          backHref={jpHref("/dictionary?type=kanji")}
          backLabel="Back to Dictionary"
        />
        <div
          className="h-64 rounded-[8px] border"
          style={{ backgroundColor: "var(--jp-surface)", borderColor: "var(--jp-border)" }}
        />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        <ToolPageHeader
          eyebrow="Kanji Study Sheet"
          japaneseLabel="漢字"
          title={decoded}
          backHref={jpHref("/dictionary?type=kanji")}
          backLabel="Back to Dictionary"
        />
        <JpEmptyState
          glyph="漢字"
          title="Kanji entry unavailable"
          description={error ?? `No canonical KANJIDIC2 record found for “${decoded}”.`}
          action={
            <JpButton href={jpHref("/dictionary?type=kanji")} variant="secondary" size="sm">
              Search Kanji
            </JpButton>
          }
        />
      </div>
    );
  }

  const histLevel = data.historicalJlpt4Level ?? data.historical_jlpt_4level ?? null;
  const onAll = data.readings?.on ?? [];
  const kunAll = data.readings?.kun ?? [];
  const nanori = data.readings?.nanori ?? [];
  const onPrimary = onAll.filter((r) => r.isPrimary || r.isCommon);
  const onOther = onAll.filter((r) => !(r.isPrimary || r.isCommon));
  const kunPrimary = kunAll.filter((r) => r.isPrimary || r.isCommon);
  const kunOther = kunAll.filter((r) => !(r.isPrimary || r.isCommon));
  const hasExtraReadings = onOther.length > 0 || kunOther.length > 0 || nanori.length > 0;

  const enMeanings = (data.meanings ?? []).filter((m) => m.language === "en" || !m.language);
  const formalRadicals = (data.components ?? []).filter((c) => c.isFormalRadical);
  const visualComponents = (data.components ?? []).filter((c) => !c.isFormalRadical);

  const relatedVocabList = data.linkedVocabulary ?? data.relatedVocab ?? [];
  const strokeSource = data.strokeData?.available ? data.strokeData : data.strokeAsset ?? null;
  const similarList: SimilarKanjiItem[] = Array.isArray(data.similarKanji)
    ? data.similarKanji
    : [
        ...(data.similarKanji?.sameRadical ?? []),
        ...(data.similarKanji?.sameStrokeCount ?? []),
      ].filter((item, idx, arr) => arr.findIndex((x) => x.character === item.character) === idx).slice(0, 12);

  // Group related vocabulary by JLPT level for clear cross-level progression
  const vocabByLevel = new Map<string, typeof relatedVocabList>();
  for (const v of relatedVocabList) {
    const key = v.jlptLevel ?? "General";
    if (!vocabByLevel.has(key)) vocabByLevel.set(key, []);
    vocabByLevel.get(key)!.push(v);
  }
  const levelOrder = ["N5", "N4", "N3", "N2", "N1", "General"];

  const cardId = `kanji:${data.character}:meaning`;
  const bookmarked = hydrated && isBookmarked("kanji", data.id);
  const inQueue = hydrated && Boolean(reviewCards[cardId]);

  const handleQueue = () => {
    ensureReviewCard(cardId, {
      targetId: data.id,
      targetType: "kanji",
      courseId: jlptToCourseId(data.jlptLevel),
      jlptLevel: data.jlptLevel,
      direction: "Kanji Meaning",
    });
    setQueuedNotice(`Added ${data.character} to your FSRS spaced repetition queue.`);
    window.setTimeout(() => setQueuedNotice(null), 2600);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <ToolPageHeader
        eyebrow="Canonical Kanji Study Sheet"
        japaneseLabel="漢字シート"
        title={`${data.character} — ${data.primaryMeaningEn || enMeanings[0]?.meaning || "Kanji Entry"}`}
        backHref={jpHref("/dictionary?type=kanji")}
        backLabel="Back to Dictionary"
        actions={
          <>
            <JpButton
              variant={bookmarked ? "subtle" : "secondary"}
              size="sm"
              ariaPressed={bookmarked}
              onClick={() =>
                toggleBookmark({
                  entityType: "kanji",
                  entityId: data.id,
                  label: data.character,
                  reading: data.primaryOnReading ?? data.primaryKunReading ?? undefined,
                  gloss: data.primaryMeaningEn ?? enMeanings[0]?.meaning ?? undefined,
                  courseId: jlptToCourseId(data.jlptLevel),
                })
              }
            >
              <IconBookmark className="h-3.5 w-3.5" />
              {bookmarked ? "Bookmarked" : "Bookmark"}
            </JpButton>
            <JpButton variant={inQueue ? "subtle" : "primary"} size="sm" onClick={handleQueue}>
              <IconClock className="h-3.5 w-3.5" />
              {inQueue ? "In FSRS Queue" : "Add to FSRS"}
            </JpButton>
          </>
        }
      />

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

      {/* Top Hero Row: Focal Character + Stroke Order Viewer */}
      <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <JpSurface padding="lg" className="lg:col-span-7 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-start gap-5">
            <div
              className="jp-font-mincho flex h-28 w-28 shrink-0 items-center justify-center rounded-[10px] border text-6xl leading-none select-text sm:h-32 sm:w-32 sm:text-7xl"
              style={{
                backgroundColor: "var(--jp-surface-deep)",
                borderColor: "var(--jp-border)",
                color: "var(--jp-text)",
              }}
              lang="ja"
            >
              {data.character}
            </div>
            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {data.jlptLevel ? (
                  <CourseTag courseId={jlptToCourseId(data.jlptLevel)} />
                ) : (
                  <JpBadge tone="neutral">Non-JLPT (KANJIDIC2)</JpBadge>
                )}
                {data.isSupplementary && <JpBadge tone="pink">Supplementary</JpBadge>}
                {histLevel && (
                  <span title="Legacy pre-2010 4-level KANJIDIC2 tag — kept strictly separate from modern 5-level JLPT.">
                    <JpBadge tone="warn" mono>
                      historical_jlpt_4level: {histLevel}
                    </JpBadge>
                  </span>
                )}
              </div>

              <div>
                <div
                  className="font-mono text-[10px] uppercase tracking-wider mb-1"
                  style={{ color: "var(--jp-text-subtle)" }}
                >
                  Meanings
                </div>
                <p className="text-lg font-medium leading-snug" style={{ color: "var(--jp-text)" }}>
                  {enMeanings.length > 0
                    ? enMeanings.map((m) => m.meaning).join(", ")
                    : data.primaryMeaningEn || "—"}
                </p>
              </div>

              {/* Compact structural metadata */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 pt-1 text-xs sm:grid-cols-4">
                <div>
                  <span className="block font-mono text-[10px] uppercase" style={{ color: "var(--jp-text-subtle)" }}>
                    Strokes
                  </span>
                  <span className="font-mono font-semibold" style={{ color: "var(--jp-text)" }}>
                    {data.strokeCount}
                  </span>
                </div>
                <div>
                  <span className="block font-mono text-[10px] uppercase" style={{ color: "var(--jp-text-subtle)" }}>
                    Radical
                  </span>
                  <span className="font-medium" style={{ color: "var(--jp-text)" }} lang="ja">
                    {data.classicalRadicalChar || "—"}{" "}
                    {data.classicalRadicalNumber ? `(#${data.classicalRadicalNumber})` : ""}
                  </span>
                </div>
                <div>
                  <span className="block font-mono text-[10px] uppercase" style={{ color: "var(--jp-text-subtle)" }}>
                    Grade
                  </span>
                  <span className="font-mono" style={{ color: "var(--jp-text)" }}>
                    {data.grade ? `Kyōiku ${data.grade}` : "—"}
                  </span>
                </div>
                <div>
                  <span className="block font-mono text-[10px] uppercase" style={{ color: "var(--jp-text-subtle)" }}>
                    Freq Rank
                  </span>
                  <span className="font-mono" style={{ color: "var(--jp-text)" }}>
                    {data.frequencyRank ? `#${data.frequencyRank}` : "—"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Prioritized Readings */}
          <div className="space-y-3 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div
                  className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: "var(--jp-blue-hi)" }}
                >
                  On&apos;yomi (音読み)
                </div>
                <div className="flex flex-wrap gap-1.5" lang="ja">
                  {(onPrimary.length > 0 ? onPrimary : onOther.slice(0, 3)).map((r, i) => (
                    <span
                      key={`on-${i}`}
                      className="rounded-[5px] border px-2.5 py-1 text-sm font-medium"
                      style={{
                        backgroundColor: "var(--jp-blue-soft)",
                        borderColor: "color-mix(in srgb, var(--jp-blue-hi) 26%, transparent)",
                        color: "var(--jp-text)",
                      }}
                    >
                      {r.reading}
                    </span>
                  ))}
                  {onPrimary.length === 0 && onOther.length === 0 && (
                    <span className="text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                      None recorded
                    </span>
                  )}
                </div>
              </div>

              <div>
                <div
                  className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: "var(--jp-pink)" }}
                >
                  Kun&apos;yomi (訓読み)
                </div>
                <div className="flex flex-wrap gap-1.5" lang="ja">
                  {(kunPrimary.length > 0 ? kunPrimary : kunOther.slice(0, 3)).map((r, i) => (
                    <span
                      key={`kun-${i}`}
                      className="rounded-[5px] border px-2.5 py-1 text-sm font-medium"
                      style={{
                        backgroundColor: "var(--jp-pink-soft)",
                        borderColor: "color-mix(in srgb, var(--jp-pink) 28%, transparent)",
                        color: "var(--jp-text)",
                      }}
                    >
                      {r.reading}
                    </span>
                  ))}
                  {kunPrimary.length === 0 && kunOther.length === 0 && (
                    <span className="text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                      None recorded
                    </span>
                  )}
                </div>
              </div>
            </div>

            {hasExtraReadings && (
              <div>
                <JpButton
                  size="sm"
                  variant="ghost"
                  ariaExpanded={showRareReadings}
                  onClick={() => setShowRareReadings((v) => !v)}
                >
                  {showRareReadings ? "Hide" : "Show"} additional / nanori readings (
                  {onOther.length + kunOther.length + nanori.length})
                </JpButton>
                {showRareReadings && (
                  <div
                    className="mt-2 space-y-2 rounded-[6px] border p-3 text-xs"
                    style={{
                      backgroundColor: "var(--jp-surface-deep)",
                      borderColor: "var(--jp-border)",
                    }}
                  >
                    {onOther.length > 0 && (
                      <div>
                        <span className="font-mono text-[10px] uppercase mr-2" style={{ color: "var(--jp-text-subtle)" }}>
                          Other On:
                        </span>
                        <span lang="ja" style={{ color: "var(--jp-text-muted)" }}>
                          {onOther.map((r) => r.reading).join("、 ")}
                        </span>
                      </div>
                    )}
                    {kunOther.length > 0 && (
                      <div>
                        <span className="font-mono text-[10px] uppercase mr-2" style={{ color: "var(--jp-text-subtle)" }}>
                          Other Kun:
                        </span>
                        <span lang="ja" style={{ color: "var(--jp-text-muted)" }}>
                          {kunOther.map((r) => r.reading).join("、 ")}
                        </span>
                      </div>
                    )}
                    {nanori.length > 0 && (
                      <div>
                        <span className="font-mono text-[10px] uppercase mr-2" style={{ color: "var(--jp-text-subtle)" }}>
                          Nanori (names):
                        </span>
                        <span lang="ja" style={{ color: "var(--jp-text-muted)" }}>
                          {nanori.map((r) => r.reading).join("、 ")}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {data.mnemonicHint && (
            <div
              className="rounded-[6px] border px-3.5 py-2.5 text-xs leading-relaxed"
              style={{
                backgroundColor: "var(--jp-surface-deep)",
                borderColor: "var(--jp-border)",
                color: "var(--jp-text-muted)",
              }}
            >
              <strong style={{ color: "var(--jp-text)" }}>Study hint:</strong> {data.mnemonicHint}
            </div>
          )}
        </JpSurface>

        {/* Interactive KanjiVG Stroke Order Panel */}
        <JpSurface padding="md" className="lg:col-span-5 flex flex-col items-center justify-center">
          <div
            className="mb-3 w-full text-center font-mono text-[10px] uppercase tracking-[0.14em]"
            style={{ color: "var(--jp-text-subtle)" }}
          >
            Stroke Order · KanjiVG
          </div>
          <KanjiStrokeViewer
            character={data.character}
            strokes={strokeSource?.strokes}
            viewBox={strokeSource?.viewBox ?? "0 0 109 109"}
            componentTree={strokeSource?.componentTree}
            size="md"
          />
        </JpSurface>
      </div>

      {/* Formal Radical vs Visual Components */}
      {(formalRadicals.length > 0 || visualComponents.length > 0) && (
        <JpSurface padding="md" className="mb-6">
          <h2
            className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: "var(--jp-text-subtle)" }}
          >
            Structure: Formal Radical vs Visual Components
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-2 text-xs font-medium" style={{ color: "var(--jp-text)" }}>
                Formal Classical Radical (部首)
              </div>
              <div className="flex flex-wrap gap-2">
                {formalRadicals.length > 0 ? (
                  formalRadicals.map((c, idx) => (
                    <span
                      key={`fr-${idx}`}
                      className="inline-flex items-center gap-2 rounded-[6px] border px-3 py-1.5 text-sm"
                      style={{
                        backgroundColor: "var(--jp-blue-soft)",
                        borderColor: "color-mix(in srgb, var(--jp-blue-hi) 30%, transparent)",
                        color: "var(--jp-text)",
                      }}
                    >
                      <span className="jp-font-mincho text-lg" lang="ja">
                        {c.componentChar}
                      </span>
                      {c.position && (
                        <span className="font-mono text-[10px]" style={{ color: "var(--jp-text-muted)" }}>
                          {c.position}
                        </span>
                      )}
                    </span>
                  ))
                ) : (
                  <span className="text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                    Radical #{data.classicalRadicalNumber ?? "—"} ({data.classicalRadicalChar ?? "—"})
                  </span>
                )}
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-medium" style={{ color: "var(--jp-text)" }}>
                Visual KanjiVG Components (parts)
              </div>
              <div className="flex flex-wrap gap-2">
                {visualComponents.length > 0 ? (
                  visualComponents.map((c, idx) => (
                    <span
                      key={`vc-${idx}`}
                      className="inline-flex items-center gap-2 rounded-[6px] border px-3 py-1.5 text-sm"
                      style={{
                        backgroundColor: "var(--jp-surface-deep)",
                        borderColor: "var(--jp-border)",
                        color: "var(--jp-text)",
                      }}
                    >
                      <span className="jp-font-mincho text-lg" lang="ja">
                        {c.componentChar}
                      </span>
                      {c.position && (
                        <span className="font-mono text-[10px]" style={{ color: "var(--jp-text-subtle)" }}>
                          {c.position}
                        </span>
                      )}
                    </span>
                  ))
                ) : (
                  <span className="text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                    Atomic character (no sub-components extracted).
                  </span>
                )}
              </div>
            </div>
          </div>
        </JpSurface>
      )}

      {/* Cross-Level Related Vocabulary */}
      <section className="mb-6" aria-labelledby="kanji-related-vocab">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2
            id="kanji-related-vocab"
            className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: "var(--jp-text-subtle)" }}
          >
            Related Vocabulary Across JLPT Levels ({relatedVocabList.length})
          </h2>
          <span className="text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
            A single kanji appears progressively from N5 to N1 words.
          </span>
        </div>

        {relatedVocabList.length === 0 ? (
          <JpEmptyState
            glyph="語彙"
            title="No linked vocabulary entries"
            description={`No curriculum vocabulary records were linked directly to “${data.character}”.`}
            action={
              <JpButton
                href={jpHref(`/dictionary?q=${encodeURIComponent(data.character)}&type=vocab`)}
                variant="secondary"
                size="sm"
              >
                Search dictionary for {data.character}
              </JpButton>
            }
          />
        ) : (
          <div className="space-y-4">
            {levelOrder
              .filter((lvl) => vocabByLevel.has(lvl))
              .map((lvl) => {
                const items = vocabByLevel.get(lvl)!;
                return (
                  <JpSurface key={lvl} padding="sm">
                    <div className="mb-2.5 flex items-center gap-2">
                      {lvl !== "General" ? (
                        <CourseTag courseId={lvl.toLowerCase() as "n5" | "n4" | "n3" | "n2" | "n1"} compact />
                      ) : (
                        <JpBadge tone="neutral">General Dictionary</JpBadge>
                      )}
                      <span className="font-mono text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                        {items.length} word{items.length === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {items.map((v) => (
                        <Link
                          key={v.id}
                          href={jpHref(`/dictionary/vocabulary/${encodeURIComponent(v.id)}`)}
                          className="rounded-[6px] border px-3 py-2 transition-colors hover:border-[var(--jp-border-strong)] hover:bg-[var(--jp-surface-hover)]"
                          style={{
                            borderColor: "var(--jp-border)",
                            backgroundColor: "var(--jp-surface-deep)",
                          }}
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span
                              className="jp-font-mincho text-base font-semibold"
                              style={{ color: "var(--jp-text)" }}
                              lang="ja"
                            >
                              {v.headword}
                            </span>
                            <span
                              className="text-[11px] truncate"
                              style={{ color: "var(--jp-text-muted)" }}
                              lang="ja"
                            >
                              {v.primaryReading}
                            </span>
                          </div>
                          <p
                            className="mt-0.5 truncate text-xs"
                            style={{ color: "var(--jp-text-muted)" }}
                          >
                            {v.primaryGlossEn}
                          </p>
                        </Link>
                      ))}
                    </div>
                  </JpSurface>
                );
              })}
          </div>
        )}
      </section>

      {/* Similar Kanji */}
      {similarList.length > 0 && (
        <JpSurface padding="md" className="mb-6">
          <h2
            className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: "var(--jp-text-subtle)" }}
          >
            Similar Radical / Stroke-Count Kanji
          </h2>
          <div className="flex flex-wrap gap-2">
            {similarList.map((sk) => (
              <Link
                key={sk.character}
                href={jpHref(`/dictionary/kanji/${encodeURIComponent(sk.character)}`)}
                className="flex items-center gap-2 rounded-[6px] border px-3 py-2 transition-colors hover:border-[var(--jp-border-strong)] hover:bg-[var(--jp-surface-hover)]"
                style={{
                  borderColor: "var(--jp-border)",
                  backgroundColor: "var(--jp-surface-deep)",
                }}
              >
                <span className="jp-font-mincho text-2xl leading-none" style={{ color: "var(--jp-text)" }} lang="ja">
                  {sk.character}
                </span>
                <div className="min-w-0 leading-tight">
                  <div className="max-w-[110px] truncate text-[11px] font-medium" style={{ color: "var(--jp-text)" }}>
                    {sk.primaryMeaningEn || "—"}
                  </div>
                  <div className="font-mono text-[10px]" style={{ color: "var(--jp-text-subtle)" }}>
                    {sk.strokeCount ?? "?"}st {sk.jlptLevel ? `· ${sk.jlptLevel}` : ""}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </JpSurface>
      )}

      {/* Attribution */}
      <p className="text-[11px] leading-relaxed" style={{ color: "var(--jp-text-subtle)" }}>
        Sources: KANJIDIC2 2026-355 (EDRDG, CC BY-SA 4.0) · OpenJLPT 0.3.0 modern 5-level JLPT
        classification (CC BY-SA 4.0) · KanjiVG stroke order SVGs © Ulrich Apel (CC BY-SA 3.0).{" "}
        Legacy pre-2010 4-level tags are displayed separately as{" "}
        <code className="font-mono">historical_jlpt_4level</code>.{" "}
        <Link href={jpHref("/sources")} className="underline hover:opacity-80">
          Full attribution
        </Link>
        .
      </p>
    </div>
  );
}
