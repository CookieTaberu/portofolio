"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CourseTag,
  IconBookmark,
  IconChevronLeft,
  IconChevronRight,
  IconClock,
  IconSearch,
  IconX,
  JpBadge,
  JpButton,
  JpEmptyState,
  JpSurface,
} from "@/components/jp/ui";
import { useJpPlatform } from "@/context/JpPlatformContext";
import { ToolPageHeader } from "./ToolPageHeader";
import {
  COMMON_POS_OPTIONS,
  JLPT_LEVELS,
  jlptToCourseId,
  KANGXI_RADICALS,
  looksLikeIndonesianQuery,
} from "./tool-utils";
import type { JlptLevel } from "@/lib/jp/db/types";

type DictType = "all" | "vocab" | "kanji" | "grammar";

interface DictVocabHit {
  id: string;
  jmdictId?: number | null;
  headword: string;
  primaryReading: string;
  primaryGlossEn: string;
  jlptLevel: JlptLevel | null;
  isJlptCore?: boolean;
  isCuratedJlpt?: boolean;
  isCommon?: boolean;
  pos?: string[];
  verbClass?: string | null;
}

interface DictKanjiHit {
  id: string;
  character: string;
  jlptLevel: JlptLevel | null;
  historicalJlpt4Level?: number | null;
  isCuratedJlpt?: boolean;
  strokeCount: number;
  primaryOnReading: string | null;
  primaryKunReading: string | null;
  primaryMeaningEn: string | null;
}

interface DictGrammarHit {
  id: string;
  slug: string;
  pattern: string;
  reading: string | null;
  jlptLevel: JlptLevel;
  category: string | null;
  shortMeaning: string;
  isCuratedJlpt?: boolean;
}

interface DeinflectionHit {
  lemma: string;
  chain: string[];
  confidence?: number;
  entries?: DictVocabHit[];
  matchedVocab?: DictVocabHit[];
}

interface DictionaryResponse {
  query?: string;
  page?: number;
  pageSize?: number;
  totals?: {
    vocab?: number;
    kanji?: number;
    grammar?: number;
    all?: number;
  };
  vocab?: DictVocabHit[];
  kanji?: DictKanjiHit[];
  grammar?: DictGrammarHit[];
  deinflections?: DeinflectionHit[];
  indonesianGlossesAvailable?: boolean;
  // Optional flat shape tolerance
  items?: Array<{
    type: "vocab" | "kanji" | "grammar";
    data: DictVocabHit | DictKanjiHit | DictGrammarHit;
  }>;
  total?: number;
  hasMore?: boolean;
}

const EXAMPLE_QUERIES = ["食べたくなかった", "食べる", "図書館", "library", "日", "ながら"];

export function DictionaryView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { jpHref, isBookmarked, toggleBookmark, ensureReviewCard, reviewCards, hydrated } =
    useJpPlatform();

  const initialQ = searchParams.get("q") ?? "";
  const initialType = (searchParams.get("type") as DictType) || "all";
  const initialLevel = searchParams.get("level") ?? "all";
  const initialRadical = searchParams.get("radical") ?? "";
  const initialMinStrokes = searchParams.get("minStrokes") ?? "";
  const initialMaxStrokes = searchParams.get("maxStrokes") ?? "";
  const initialPos = searchParams.get("pos") ?? "";
  const initialPage = Math.max(1, Number(searchParams.get("page") || 1) || 1);

  const [queryInput, setQueryInput] = useState(initialQ);
  const [appliedQuery, setAppliedQuery] = useState(initialQ);
  const [type, setType] = useState<DictType>(
    ["all", "vocab", "kanji", "grammar"].includes(initialType) ? initialType : "all"
  );
  const [level, setLevel] = useState<string>(initialLevel);
  const [radical, setRadical] = useState<string>(initialRadical);
  const [minStrokes, setMinStrokes] = useState<string>(initialMinStrokes);
  const [maxStrokes, setMaxStrokes] = useState<string>(initialMaxStrokes);
  const [pos, setPos] = useState<string>(initialPos);
  const [page, setPage] = useState<number>(initialPage);
  const [showFilters, setShowFilters] = useState(Boolean(initialRadical || initialMinStrokes || initialMaxStrokes || initialPos));
  const [radicalPickerOpen, setRadicalPickerOpen] = useState(false);

  const [data, setData] = useState<DictionaryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [queuedNotice, setQueuedNotice] = useState<string | null>(null);

  const pageSize = 24;

  const syncUrl = useCallback(
    (next: {
      q: string;
      type: DictType;
      level: string;
      radical: string;
      minStrokes: string;
      maxStrokes: string;
      pos: string;
      page: number;
    }) => {
      const sp = new URLSearchParams();
      if (next.q.trim()) sp.set("q", next.q.trim());
      if (next.type !== "all") sp.set("type", next.type);
      if (next.level !== "all") sp.set("level", next.level);
      if (next.radical) sp.set("radical", next.radical);
      if (next.minStrokes) sp.set("minStrokes", next.minStrokes);
      if (next.maxStrokes) sp.set("maxStrokes", next.maxStrokes);
      if (next.pos) sp.set("pos", next.pos);
      if (next.page > 1) sp.set("page", String(next.page));
      const qs = sp.toString();
      router.replace(jpHref(qs ? `/dictionary?${qs}` : "/dictionary"), { scroll: false });
    },
    [jpHref, router]
  );

  const fetchResults = useCallback(
    async (params: {
      q: string;
      type: DictType;
      level: string;
      radical: string;
      minStrokes: string;
      maxStrokes: string;
      pos: string;
      page: number;
    }) => {
      setLoading(true);
      setError(null);
      try {
        const sp = new URLSearchParams();
        if (params.q.trim()) sp.set("q", params.q.trim());
        sp.set("type", params.type);
        if (params.level && params.level !== "all") sp.set("level", params.level);
        if (params.radical) sp.set("radical", params.radical);
        if (params.minStrokes) sp.set("minStrokes", params.minStrokes);
        if (params.maxStrokes) sp.set("maxStrokes", params.maxStrokes);
        if (params.pos) sp.set("pos", params.pos);
        sp.set("page", String(params.page));
        sp.set("pageSize", String(pageSize));

        const res = await fetch(`/api/jp/dictionary?${sp.toString()}`, { cache: "no-store" });
        if (!res.ok) {
          throw new Error(`Dictionary query failed (${res.status}).`);
        }
        const json = (await res.json()) as DictionaryResponse;
        setData(json);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not reach dictionary API.");
        setData(null);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const params = {
      q: appliedQuery,
      type,
      level,
      radical,
      minStrokes,
      maxStrokes,
      pos,
      page,
    };
    void fetchResults(params);
    syncUrl(params);
  }, [appliedQuery, type, level, radical, minStrokes, maxStrokes, pos, page, fetchResults, syncUrl]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedQuery(queryInput.trim());
  };

  const applySample = (sample: string) => {
    setQueryInput(sample);
    setPage(1);
    setAppliedQuery(sample);
  };

  const clearFilters = () => {
    setQueryInput("");
    setAppliedQuery("");
    setType("all");
    setLevel("all");
    setRadical("");
    setMinStrokes("");
    setMaxStrokes("");
    setPos("");
    setPage(1);
  };

  const handleAddToFsrs = (
    cardId: string,
    label: string,
    targetType: "vocab" | "kanji" | "grammar",
    entityId: string,
    jlptLevel: JlptLevel | null,
    direction: string
  ) => {
    ensureReviewCard(cardId, {
      targetId: entityId,
      targetType,
      courseId: jlptToCourseId(jlptLevel),
      jlptLevel,
      direction,
    });
    setQueuedNotice(`Added “${label}” to your FSRS review queue.`);
    window.setTimeout(() => setQueuedNotice(null), 2600);
  };

  // Normalize response arrays in case API returns flat or grouped payload
  const vocabHits: DictVocabHit[] =
    data?.vocab ??
    (data?.items
      ?.filter((i) => i.type === "vocab")
      .map((i) => i.data as DictVocabHit) ?? []);
  const kanjiHits: DictKanjiHit[] =
    data?.kanji ??
    (data?.items
      ?.filter((i) => i.type === "kanji")
      .map((i) => i.data as DictKanjiHit) ?? []);
  const grammarHits: DictGrammarHit[] =
    data?.grammar ??
    (data?.items
      ?.filter((i) => i.type === "grammar")
      .map((i) => i.data as DictGrammarHit) ?? []);
  const deinflections = data?.deinflections ?? [];

  const totalResults =
    data?.totals?.all ??
    data?.total ??
    (data?.totals
      ? (data.totals.vocab ?? 0) + (data.totals.kanji ?? 0) + (data.totals.grammar ?? 0)
      : vocabHits.length + kanjiHits.length + grammarHits.length);

  const totalPages = Math.max(1, Math.ceil(totalResults / pageSize));
  const showIndonesianNotice =
    appliedQuery.trim().length > 0 && looksLikeIndonesianQuery(appliedQuery);

  const selectedRadicalObj = radical
    ? KANGXI_RADICALS.find((r) => String(r.number) === radical)
    : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <ToolPageHeader
        eyebrow="Global Reference"
        japaneseLabel="辞書"
        title="Unified Dictionary"
        description="Server-paginated search across 211,308 JMdict vocabulary entries, 13,108 KANJIDIC2 kanji, and 526 OpenJLPT grammar patterns with automatic Japanese de-inflection."
      />

      {/* Search Form */}
      <JpSurface padding="md" className="mb-5">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <IconSearch
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Search kanji, kana, romaji, English, or inflected word (e.g. 食べたくなかった)..."
                aria-label="Search Japanese dictionary"
                className="min-h-[44px] w-full rounded-[6px] border py-2 pl-10 pr-9 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--jp-blue-hi)]"
                style={{
                  backgroundColor: "var(--jp-surface-deep)",
                  borderColor: "var(--jp-border)",
                  color: "var(--jp-text)",
                }}
              />
              {queryInput && (
                <button
                  type="button"
                  onClick={() => {
                    setQueryInput("");
                    setAppliedQuery("");
                    setPage(1);
                  }}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 hover:bg-[var(--jp-surface-hover)] cursor-pointer"
                  style={{ color: "var(--jp-text-subtle)" }}
                >
                  <IconX className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <JpButton type="submit" variant="primary" size="md">
                <IconSearch className="h-4 w-4" />
                Search
              </JpButton>
              <JpButton
                type="button"
                variant="secondary"
                size="md"
                onClick={() => setShowFilters((v) => !v)}
                ariaExpanded={showFilters}
              >
                Filters{radical || minStrokes || maxStrokes || pos ? " •" : ""}
              </JpButton>
            </div>
          </div>

          {/* Primary Type & Level Filter Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Entry type">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "vocab", label: "Vocab" },
                  { id: "kanji", label: "Kanji" },
                  { id: "grammar", label: "Grammar" },
                ] as const
              ).map((tab) => {
                const active = type === tab.id;
                return (
                  <JpButton
                    key={tab.id}
                    variant={active ? "subtle" : "ghost"}
                    size="sm"
                    ariaPressed={active}
                    onClick={() => {
                      setType(tab.id);
                      setPage(1);
                    }}
                  >
                    {tab.label}
                  </JpButton>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="JLPT level">
              <JpButton
                variant={level === "all" ? "subtle" : "ghost"}
                size="sm"
                ariaPressed={level === "all"}
                onClick={() => {
                  setLevel("all");
                  setPage(1);
                }}
              >
                All Levels
              </JpButton>
              {JLPT_LEVELS.map((lvl) => {
                const active = level === lvl;
                return (
                  <JpButton
                    key={lvl}
                    variant={active ? "subtle" : "ghost"}
                    size="sm"
                    ariaPressed={active}
                    onClick={() => {
                      setLevel(lvl);
                      setPage(1);
                    }}
                  >
                    {lvl}
                  </JpButton>
                );
              })}
            </div>
          </div>

          {/* Secondary Filters: Radical, Strokes, POS */}
          {showFilters && (
            <div
              className="grid grid-cols-1 gap-3 border-t pt-3 sm:grid-cols-4"
              style={{ borderColor: "var(--jp-border)" }}
            >
              <div>
                <label
                  htmlFor="dict-pos"
                  className="mb-1 block font-mono text-[10px] uppercase tracking-wider"
                  style={{ color: "var(--jp-text-subtle)" }}
                >
                  Part of Speech
                </label>
                <select
                  id="dict-pos"
                  value={pos}
                  onChange={(e) => {
                    setPos(e.target.value);
                    setPage(1);
                  }}
                  className="min-h-[38px] w-full rounded-[6px] border px-2.5 text-xs"
                  style={{
                    backgroundColor: "var(--jp-surface-deep)",
                    borderColor: "var(--jp-border)",
                    color: "var(--jp-text)",
                  }}
                >
                  {COMMON_POS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="dict-min-strokes"
                  className="mb-1 block font-mono text-[10px] uppercase tracking-wider"
                  style={{ color: "var(--jp-text-subtle)" }}
                >
                  Min Strokes (Kanji)
                </label>
                <input
                  id="dict-min-strokes"
                  type="number"
                  min={1}
                  max={30}
                  value={minStrokes}
                  onChange={(e) => {
                    setMinStrokes(e.target.value);
                    setPage(1);
                  }}
                  placeholder="e.g. 4"
                  className="min-h-[38px] w-full rounded-[6px] border px-2.5 text-xs font-mono"
                  style={{
                    backgroundColor: "var(--jp-surface-deep)",
                    borderColor: "var(--jp-border)",
                    color: "var(--jp-text)",
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor="dict-max-strokes"
                  className="mb-1 block font-mono text-[10px] uppercase tracking-wider"
                  style={{ color: "var(--jp-text-subtle)" }}
                >
                  Max Strokes (Kanji)
                </label>
                <input
                  id="dict-max-strokes"
                  type="number"
                  min={1}
                  max={30}
                  value={maxStrokes}
                  onChange={(e) => {
                    setMaxStrokes(e.target.value);
                    setPage(1);
                  }}
                  placeholder="e.g. 12"
                  className="min-h-[38px] w-full rounded-[6px] border px-2.5 text-xs font-mono"
                  style={{
                    backgroundColor: "var(--jp-surface-deep)",
                    borderColor: "var(--jp-border)",
                    color: "var(--jp-text)",
                  }}
                />
              </div>

              <div>
                <div
                  className="mb-1 font-mono text-[10px] uppercase tracking-wider"
                  style={{ color: "var(--jp-text-subtle)" }}
                >
                  Kangxi Radical (1–214)
                </div>
                <div className="flex gap-1.5">
                  <JpButton
                    type="button"
                    size="sm"
                    variant="secondary"
                    fullWidth
                    onClick={() => setRadicalPickerOpen((o) => !o)}
                  >
                    {selectedRadicalObj
                      ? `#${selectedRadicalObj.number} ${selectedRadicalObj.char} (${selectedRadicalObj.name})`
                      : radical
                        ? `Radical #${radical}`
                        : "Pick Radical"}
                  </JpButton>
                  {radical && (
                    <JpButton
                      type="button"
                      size="sm"
                      variant="ghost"
                      ariaLabel="Clear radical filter"
                      onClick={() => {
                        setRadical("");
                        setPage(1);
                      }}
                    >
                      <IconX className="h-3.5 w-3.5" />
                    </JpButton>
                  )}
                </div>
              </div>

              {radicalPickerOpen && (
                <div
                  className="sm:col-span-4 rounded-[6px] border p-3"
                  style={{
                    backgroundColor: "var(--jp-surface-deep)",
                    borderColor: "var(--jp-border)",
                  }}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium" style={{ color: "var(--jp-text-muted)" }}>
                      Select a classical Kangxi radical (or enter any number 1–214)
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={214}
                      value={radical}
                      onChange={(e) => {
                        setRadical(e.target.value);
                        setType("kanji");
                        setPage(1);
                      }}
                      placeholder="#1–214"
                      aria-label="Kangxi radical number"
                      className="w-24 rounded-[4px] border px-2 py-1 font-mono text-xs"
                      style={{
                        backgroundColor: "var(--jp-surface)",
                        borderColor: "var(--jp-border)",
                        color: "var(--jp-text)",
                      }}
                    />
                  </div>
                  <div className="flex max-h-40 flex-wrap gap-1 overflow-y-auto">
                    {KANGXI_RADICALS.map((r) => {
                      const active = radical === String(r.number);
                      return (
                        <button
                          key={r.number}
                          type="button"
                          onClick={() => {
                            setRadical(String(r.number));
                            setType("kanji");
                            setRadicalPickerOpen(false);
                            setPage(1);
                          }}
                          title={`#${r.number} ${r.name}`}
                          className="inline-flex min-h-[30px] items-center gap-1 rounded-[4px] border px-2 text-xs cursor-pointer transition-colors hover:border-[var(--jp-border-strong)]"
                          style={{
                            backgroundColor: active ? "var(--jp-blue-soft)" : "var(--jp-surface)",
                            borderColor: active ? "var(--jp-blue-hi)" : "var(--jp-border)",
                            color: active ? "var(--jp-blue-hi)" : "var(--jp-text)",
                          }}
                        >
                          <span className="jp-font-mincho text-sm" lang="ja">
                            {r.char}
                          </span>
                          <span className="font-mono text-[10px] opacity-65">{r.number}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Quick sample queries */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
            <span style={{ color: "var(--jp-text-subtle)" }}>Try:</span>
            {EXAMPLE_QUERIES.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => applySample(sample)}
                className="rounded-[4px] border px-2 py-0.5 transition-colors hover:border-[var(--jp-border-strong)] cursor-pointer"
                style={{
                  borderColor: "var(--jp-border)",
                  color: "var(--jp-text-muted)",
                  backgroundColor: "transparent",
                }}
              >
                {sample}
              </button>
            ))}
            {(appliedQuery || level !== "all" || type !== "all" || radical || minStrokes || maxStrokes || pos) && (
              <button
                type="button"
                onClick={clearFilters}
                className="ml-auto text-[11px] hover:underline cursor-pointer"
                style={{ color: "var(--jp-text-subtle)" }}
              >
                Reset filters
              </button>
            )}
          </div>
        </form>
      </JpSurface>

      {/* Honest Indonesian gloss coverage notice */}
      {showIndonesianNotice && (
        <div
          className="mb-4 rounded-[8px] border px-4 py-3 text-xs"
          style={{
            backgroundColor: "var(--jp-warn-soft)",
            borderColor: "color-mix(in srgb, var(--jp-warn) 35%, transparent)",
            color: "var(--jp-warn)",
          }}
        >
          <strong>Language note:</strong> JMdict 2025-03-29 contains English glosses only (0
          Indonesian gloss entries; future-ready schema). Try searching with an English meaning or
          Japanese kana/kanji instead.
        </div>
      )}

      {/* De-inflection Banner */}
      {deinflections.length > 0 && (
        <JpSurface tone="sidebar" padding="sm" className="mb-5">
          <div className="mb-2 flex items-center gap-2">
            <JpBadge tone="pink" mono>
              DE-INFLECTION
            </JpBadge>
            <span className="text-xs font-medium" style={{ color: "var(--jp-text)" }}>
              Detected inflected Japanese form for{" "}
              <span className="jp-font-mincho" lang="ja">
                “{appliedQuery}”
              </span>
            </span>
          </div>
          <div className="space-y-2">
            {deinflections.slice(0, 4).map((d, idx) => {
              const matched = d.entries?.[0] ?? d.matchedVocab?.[0];
              return (
              <div
                key={`${d.lemma}-${idx}`}
                className="flex flex-col gap-1.5 rounded-[6px] border px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                style={{
                  backgroundColor: "var(--jp-surface)",
                  borderColor: "var(--jp-border)",
                }}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="jp-font-mincho text-sm font-semibold"
                      style={{ color: "var(--jp-text)" }}
                      lang="ja"
                    >
                      {appliedQuery} → {d.lemma}
                    </span>
                    {matched?.primaryReading && (
                      <span className="text-xs" style={{ color: "var(--jp-text-muted)" }} lang="ja">
                        ({matched.primaryReading})
                      </span>
                    )}
                    {matched?.primaryGlossEn && (
                      <span className="text-xs" style={{ color: "var(--jp-text-muted)" }}>
                        — {matched.primaryGlossEn}
                      </span>
                    )}
                  </div>
                  {d.chain.length > 0 && (
                    <div
                      className="font-mono text-[11px]"
                      style={{ color: "var(--jp-text-subtle)" }}
                    >
                      Chain: {d.chain.join(" → ")}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {matched ? (
                    <JpButton
                      size="sm"
                      variant="subtle"
                      href={jpHref(`/dictionary/vocabulary/${encodeURIComponent(matched.id)}`)}
                    >
                      Open {d.lemma}
                    </JpButton>
                  ) : (
                    <JpButton
                      size="sm"
                      variant="secondary"
                      onClick={() => applySample(d.lemma)}
                    >
                      Search {d.lemma}
                    </JpButton>
                  )}
                </div>
              </div>
              );
            })}
          </div>
        </JpSurface>
      )}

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

      {/* Results Header */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div style={{ color: "var(--jp-text-muted)" }}>
          {loading
            ? "Searching canonical SQLite index..."
            : `${totalResults.toLocaleString("en-US")} result${totalResults === 1 ? "" : "s"} found`}
          {data?.totals && !loading && (
            <span className="ml-2 font-mono text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
              (vocab {(data.totals.vocab ?? 0).toLocaleString("en-US")} · kanji{" "}
              {(data.totals.kanji ?? 0).toLocaleString("en-US")} · grammar{" "}
              {(data.totals.grammar ?? 0).toLocaleString("en-US")})
            </span>
          )}
        </div>
        <div className="font-mono text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
          Page {page} of {totalPages}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <JpEmptyState
          glyph="接続"
          title="Dictionary API unavailable"
          description={`${error} Ensure the local Next.js server is running with /api/jp/dictionary connected to data/processed/japanese.sqlite.`}
          action={
            <JpButton variant="secondary" size="sm" onClick={() => fetchResults({ q: appliedQuery, type, level, radical, minStrokes, maxStrokes, pos, page })}>
              Retry search
            </JpButton>
          }
        />
      )}

      {/* Loading Skeleton */}
      {loading && !error && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-24 rounded-[8px] border"
              style={{
                backgroundColor: "var(--jp-surface)",
                borderColor: "var(--jp-border)",
                opacity: 0.65,
              }}
            />
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && vocabHits.length === 0 && kanjiHits.length === 0 && grammarHits.length === 0 && (
        <JpEmptyState
          glyph="検索"
          title="No matching entries found"
          description={
            appliedQuery
              ? `Nothing matched “${appliedQuery}” with the current filters. Try switching to “All Levels” or removing POS/stroke constraints.`
              : "Type a Japanese word, kana reading, English gloss, single kanji, or grammar pattern to search the full canonical dictionary."
          }
          action={
            <JpButton variant="secondary" size="sm" onClick={clearFilters}>
              Clear filters
            </JpButton>
          }
        />
      )}

      {/* Results Sections */}
      {!loading && !error && (
        <div className="space-y-7">
          {/* Kanji Hits */}
          {kanjiHits.length > 0 && (
            <section aria-labelledby="dict-kanji-heading">
              <div className="mb-3 flex items-center justify-between">
                <h2
                  id="dict-kanji-heading"
                  className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: "var(--jp-text-subtle)" }}
                >
                  Kanji ({kanjiHits.length})
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {kanjiHits.map((k) => {
                  const curated = Boolean(k.isCuratedJlpt || k.jlptLevel);
                  const cardId = `kanji:${k.character}:meaning`;
                  const bookmarked = hydrated && isBookmarked("kanji", k.id);
                  const inQueue = hydrated && Boolean(reviewCards[cardId]);

                  return (
                    <JpSurface key={k.id} padding="sm" className="flex flex-col justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <Link
                          href={jpHref(`/dictionary/kanji/${encodeURIComponent(k.character)}`)}
                          className="jp-font-mincho flex h-14 w-14 shrink-0 items-center justify-center rounded-[6px] border text-3xl transition-colors hover:border-[var(--jp-border-strong)]"
                          style={{
                            backgroundColor: "var(--jp-surface-deep)",
                            borderColor: "var(--jp-border)",
                            color: "var(--jp-text)",
                          }}
                          lang="ja"
                        >
                          {k.character}
                        </Link>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {k.jlptLevel ? (
                              <CourseTag courseId={jlptToCourseId(k.jlptLevel)} compact />
                            ) : null}
                            <JpBadge tone={curated ? "blue" : "neutral"}>
                              {curated ? "Curated JLPT (OpenJLPT)" : "KANJIDIC2"}
                            </JpBadge>
                          </div>
                          <Link
                            href={jpHref(`/dictionary/kanji/${encodeURIComponent(k.character)}`)}
                            className="block truncate text-sm font-semibold hover:underline"
                            style={{ color: "var(--jp-text)" }}
                          >
                            {k.primaryMeaningEn || "No primary meaning"}
                          </Link>
                          <div className="flex flex-wrap gap-x-3 text-[11px]" style={{ color: "var(--jp-text-muted)" }}>
                            {k.primaryOnReading && (
                              <span lang="ja">On: {k.primaryOnReading}</span>
                            )}
                            {k.primaryKunReading && (
                              <span lang="ja">Kun: {k.primaryKunReading}</span>
                            )}
                            <span className="font-mono">{k.strokeCount}st</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t pt-2.5" style={{ borderColor: "var(--jp-border)" }}>
                        <Link
                          href={jpHref(`/dictionary/kanji/${encodeURIComponent(k.character)}`)}
                          className="text-xs font-medium hover:underline"
                          style={{ color: "var(--jp-blue-hi)" }}
                        >
                          Study sheet →
                        </Link>
                        <div className="flex items-center gap-1">
                          <JpButton
                            size="sm"
                            variant="ghost"
                            ariaLabel={`Bookmark kanji ${k.character}`}
                            ariaPressed={bookmarked}
                            onClick={() =>
                              toggleBookmark({
                                entityType: "kanji",
                                entityId: k.id,
                                label: k.character,
                                reading: k.primaryOnReading ?? k.primaryKunReading ?? undefined,
                                gloss: k.primaryMeaningEn ?? undefined,
                                courseId: jlptToCourseId(k.jlptLevel),
                              })
                            }
                          >
                            <IconBookmark className="h-3.5 w-3.5" />
                          </JpButton>
                          <JpButton
                            size="sm"
                            variant={inQueue ? "subtle" : "secondary"}
                            onClick={() =>
                              handleAddToFsrs(
                                cardId,
                                k.character,
                                "kanji",
                                k.id,
                                k.jlptLevel,
                                "Kanji Meaning"
                              )
                            }
                          >
                            <IconClock className="h-3.5 w-3.5" />
                            {inQueue ? "Queued" : "FSRS"}
                          </JpButton>
                        </div>
                      </div>
                    </JpSurface>
                  );
                })}
              </div>
            </section>
          )}

          {/* Vocabulary Hits */}
          {vocabHits.length > 0 && (
            <section aria-labelledby="dict-vocab-heading">
              <div className="mb-3 flex items-center justify-between">
                <h2
                  id="dict-vocab-heading"
                  className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: "var(--jp-text-subtle)" }}
                >
                  Vocabulary ({vocabHits.length})
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {vocabHits.map((v) => {
                  const curated = Boolean(v.isCuratedJlpt || v.isJlptCore || v.jlptLevel);
                  const cardId = `vocab:${v.id}:meaning`;
                  const bookmarked = hydrated && isBookmarked("vocab", v.id);
                  const inQueue = hydrated && Boolean(reviewCards[cardId]);

                  return (
                    <JpSurface key={v.id} padding="sm" className="flex flex-col justify-between gap-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <Link
                              href={jpHref(`/dictionary/vocabulary/${encodeURIComponent(v.id)}`)}
                              className="jp-font-mincho text-xl font-semibold hover:underline"
                              style={{ color: "var(--jp-text)" }}
                              lang="ja"
                            >
                              {v.headword}
                            </Link>
                            {v.primaryReading && v.primaryReading !== v.headword && (
                              <span
                                className="text-xs"
                                style={{ color: "var(--jp-text-muted)" }}
                                lang="ja"
                              >
                                {v.primaryReading}
                              </span>
                            )}
                          </div>
                          <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                            {v.primaryGlossEn}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            {v.jlptLevel && (
                              <CourseTag courseId={jlptToCourseId(v.jlptLevel)} compact />
                            )}
                            <JpBadge tone={curated ? "blue" : "neutral"}>
                              {curated ? "Curated JLPT (OpenJLPT)" : "General Dictionary (JMdict)"}
                            </JpBadge>
                            {v.isCommon && <JpBadge tone="success">Common</JpBadge>}
                            {v.pos && v.pos.length > 0 && (
                              <span
                                className="font-mono text-[10px]"
                                style={{ color: "var(--jp-text-subtle)" }}
                              >
                                {v.pos.slice(0, 2).join(", ")}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t pt-2" style={{ borderColor: "var(--jp-border)" }}>
                        <Link
                          href={jpHref(`/dictionary/vocabulary/${encodeURIComponent(v.id)}`)}
                          className="text-xs font-medium hover:underline"
                          style={{ color: "var(--jp-blue-hi)" }}
                        >
                          Full entry & senses →
                        </Link>
                        <div className="flex items-center gap-1">
                          <JpButton
                            size="sm"
                            variant="ghost"
                            ariaLabel={`Bookmark ${v.headword}`}
                            ariaPressed={bookmarked}
                            onClick={() =>
                              toggleBookmark({
                                entityType: "vocab",
                                entityId: v.id,
                                label: v.headword,
                                reading: v.primaryReading,
                                gloss: v.primaryGlossEn,
                                courseId: jlptToCourseId(v.jlptLevel),
                              })
                            }
                          >
                            <IconBookmark className="h-3.5 w-3.5" />
                          </JpButton>
                          <JpButton
                            size="sm"
                            variant={inQueue ? "subtle" : "secondary"}
                            onClick={() =>
                              handleAddToFsrs(
                                cardId,
                                v.headword,
                                "vocab",
                                v.id,
                                v.jlptLevel,
                                "Vocab Reading"
                              )
                            }
                          >
                            <IconClock className="h-3.5 w-3.5" />
                            {inQueue ? "Queued" : "FSRS"}
                          </JpButton>
                        </div>
                      </div>
                    </JpSurface>
                  );
                })}
              </div>
            </section>
          )}

          {/* Grammar Hits */}
          {grammarHits.length > 0 && (
            <section aria-labelledby="dict-grammar-heading">
              <div className="mb-3 flex items-center justify-between">
                <h2
                  id="dict-grammar-heading"
                  className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: "var(--jp-text-subtle)" }}
                >
                  Grammar Patterns ({grammarHits.length})
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {grammarHits.map((g) => {
                  const cardId = `grammar:${g.id}:formation`;
                  const bookmarked = hydrated && isBookmarked("grammar", g.id);
                  const inQueue = hydrated && Boolean(reviewCards[cardId]);

                  return (
                    <JpSurface key={g.id} padding="sm" className="flex flex-col justify-between gap-2.5">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="jp-font-mincho text-lg font-semibold"
                            style={{ color: "var(--jp-text)" }}
                            lang="ja"
                          >
                            {g.pattern}
                          </span>
                          <CourseTag courseId={jlptToCourseId(g.jlptLevel)} compact />
                          <JpBadge tone="blue">Curated JLPT (OpenJLPT)</JpBadge>
                        </div>
                        <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                          {g.shortMeaning}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t pt-2" style={{ borderColor: "var(--jp-border)" }}>
                        <Link
                          href={jpHref(`/learn/${g.jlptLevel.toLowerCase()}/grammar`)}
                          className="text-xs font-medium hover:underline"
                          style={{ color: "var(--jp-blue-hi)" }}
                        >
                          Open in {g.jlptLevel} Grammar →
                        </Link>
                        <div className="flex items-center gap-1">
                          <JpButton
                            size="sm"
                            variant="ghost"
                            ariaLabel={`Bookmark grammar ${g.pattern}`}
                            ariaPressed={bookmarked}
                            onClick={() =>
                              toggleBookmark({
                                entityType: "grammar",
                                entityId: g.id,
                                label: g.pattern,
                                reading: g.reading ?? undefined,
                                gloss: g.shortMeaning,
                                courseId: jlptToCourseId(g.jlptLevel),
                              })
                            }
                          >
                            <IconBookmark className="h-3.5 w-3.5" />
                          </JpButton>
                          <JpButton
                            size="sm"
                            variant={inQueue ? "subtle" : "secondary"}
                            onClick={() =>
                              handleAddToFsrs(
                                cardId,
                                g.pattern,
                                "grammar",
                                g.id,
                                g.jlptLevel,
                                "Grammar Formation"
                              )
                            }
                          >
                            <IconClock className="h-3.5 w-3.5" />
                            {inQueue ? "Queued" : "FSRS"}
                          </JpButton>
                        </div>
                      </div>
                    </JpSurface>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Pagination */}
      {!loading && !error && totalPages > 1 && (
        <div
          className="mt-8 flex items-center justify-between border-t pt-4"
          style={{ borderColor: "var(--jp-border)" }}
        >
          <JpButton
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <IconChevronLeft className="h-4 w-4" />
            Previous
          </JpButton>
          <span className="font-mono text-xs tabular-nums" style={{ color: "var(--jp-text-muted)" }}>
            Page {page} / {totalPages}
          </span>
          <JpButton
            variant="secondary"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
            <IconChevronRight className="h-4 w-4" />
          </JpButton>
        </div>
      )}

      {/* Subtle Attribution Footnote */}
      <p className="mt-6 text-[11px] leading-relaxed" style={{ color: "var(--jp-text-subtle)" }}>
        Dictionary index combines JMdict 2025-03-29 (EDRDG, CC BY-SA 4.0 — English glosses only),
        KANJIDIC2 2026-355 (EDRDG, CC BY-SA 4.0), and curated OpenJLPT 0.3.0 (CC BY-SA 4.0).{" "}
        <Link href={jpHref("/sources")} className="underline hover:opacity-80">
          View sources &amp; licenses
        </Link>
        .
      </p>
    </div>
  );
}
