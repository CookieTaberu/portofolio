"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useJpPlatform } from "@/context/JpPlatformContext";
import { KanjiStrokeViewer } from "@/components/jp/kanji/KanjiStrokeViewer";
import {
  JpBadge,
  JpButton,
  JpEmptyState,
  JpModalDrawer,
  JpSurface,
  MasteryBadge,
  RubyText,
  IconBookmark,
  IconChevronLeft,
  IconChevronRight,
  IconRepeat,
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
import type {
  ComponentTreeNode,
  StrokePath,
} from "@/lib/jp/db/types";
import type { KanjiDetailDto, KanjiSummaryDto } from "@/lib/jp/queries";

interface KanjiListResponse {
  items?: KanjiSummaryDto[];
  total?: number;
  limit?: number;
  offset?: number;
  hasMore?: boolean;
}

const STROKE_FILTERS = [
  { label: "Any strokes", min: "", max: "" },
  { label: "1–4 strokes", min: "1", max: "4" },
  { label: "5–8 strokes", min: "5", max: "8" },
  { label: "9–12 strokes", min: "9", max: "12" },
  { label: "13+ strokes", min: "13", max: "40" },
] as const;

export function KanjiBrowserClient({ level }: { level: JlptCourseSlug }) {
  const {
    jpHref,
    masteryMap,
    isBookmarked,
    toggleBookmark,
    ensureReviewCard,
    reviewCards,
  } = useJpPlatform();

  const theme = COURSE_THEMES[level];

  const [items, setItems] = useState<KanjiSummaryDto[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const pageSize = 48;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [strokePreset, setStrokePreset] = useState(0);
  const [radicalFilter, setRadicalFilter] = useState("");
  const [suppFilter, setSuppFilter] = useState<"all" | "core" | "supp">("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const [selectedChar, setSelectedChar] = useState<string | null>(null);
  const [detail, setDetail] = useState<KanjiDetailDto | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [showRareReadings, setShowRareReadings] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [queuedNotice, setQueuedNotice] = useState<string | null>(null);

  // Fetch level kanji list
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const preset = STROKE_FILTERS[strokePreset];
    const params = new URLSearchParams({
      level: theme.level,
      page: String(page),
      pageSize: String(pageSize),
      limit: String(pageSize),
      offset: String((page - 1) * pageSize),
    });
    if (query.trim()) params.set("q", query.trim());
    if (radicalFilter.trim()) params.set("radical", radicalFilter.trim());
    if (preset.min) params.set("minStrokes", preset.min);
    if (preset.max) params.set("maxStrokes", preset.max);

    const timer = window.setTimeout(() => {
      fetchJpJson<KanjiListResponse | KanjiSummaryDto[]>(
        `/api/jp/kanji?${params.toString()}`,
        controller.signal
      )
        .then((res) => {
          const list = Array.isArray(res) ? res : asArray<KanjiSummaryDto>(res.items);
          setItems(list);
          setTotal(Array.isArray(res) ? list.length : (res.total ?? list.length));
          setSelectedChar((prev) => prev ?? list[0]?.character ?? null);
          setLoading(false);
        })
        .catch((err: unknown) => {
          if ((err as { name?: string })?.name === "AbortError") return;
          setError(err instanceof Error ? err.message : "Could not load kanji list.");
          setLoading(false);
        });
    }, 120);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [theme.level, page, query, radicalFilter, strokePreset]);

  // Fetch selected kanji detail sheet
  useEffect(() => {
    if (!selectedChar) {
      setDetail(null);
      return;
    }
    const controller = new AbortController();
    setDetailLoading(true);
    setShowRareReadings(false);
    setQueuedNotice(null);

    fetchJpJson<KanjiDetailDto>(
      `/api/jp/kanji/${encodeURIComponent(selectedChar)}`,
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
  }, [selectedChar]);

  const filteredItems = useMemo(() => {
    if (suppFilter === "all") return items;
    if (suppFilter === "supp") return items.filter((k) => k.isSupplementary);
    return items.filter((k) => !k.isSupplementary);
  }, [items, suppFilter]);

  const currentIdx = useMemo(
    () => filteredItems.findIndex((k) => k.character === selectedChar),
    [filteredItems, selectedChar]
  );

  const handleSelectKanji = useCallback((char: string) => {
    setSelectedChar(char);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileDrawerOpen(true);
    }
  }, []);

  const handlePrev = () => {
    if (currentIdx > 0) setSelectedChar(filteredItems[currentIdx - 1].character);
  };
  const handleNext = () => {
    if (currentIdx >= 0 && currentIdx < filteredItems.length - 1) {
      setSelectedChar(filteredItems[currentIdx + 1].character);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const renderStudySheet = () => {
    if (!selectedChar) {
      return (
        <JpEmptyState
          glyph="漢字"
          title="Select a kanji"
          description="Pick any character from the list to inspect stroke order, readings, components, and related vocabulary."
        />
      );
    }

    if (detailLoading || !detail) {
      return (
        <div className="py-12 text-center text-xs" style={{ color: "var(--jp-text-subtle)" }}>
          Loading study sheet for <span lang="ja">{selectedChar}</span>…
        </div>
      );
    }

    const onList = asArray(detail.readings?.on);
    const kunList = asArray(detail.readings?.kun);
    const commonOn = onList.filter((r) => r.isCommon || r.isPrimary);
    const rareOn = onList.filter((r) => !r.isCommon && !r.isPrimary);
    const commonKun = kunList.filter((r) => r.isCommon || r.isPrimary);
    const rareKun = kunList.filter((r) => !r.isCommon && !r.isPrimary);
    const nanori = asArray(detail.readings?.nanori);
    const formalComponents = asArray(detail.components).filter((c) => c.isFormalRadical);
    const visualComponents = asArray(detail.components).filter((c) => !c.isFormalRadical);
    const bookmarked = isBookmarked("kanji", detail.id);
    const meaningCardId = `${detail.id}:meaning`;
    const isQueued = Boolean(reviewCards[meaningCardId]);
    const strokes: StrokePath[] | null =
      detail.strokeData && detail.strokeData.available ? detail.strokeData.strokes : null;
    const viewBox =
      detail.strokeData && detail.strokeData.available
        ? detail.strokeData.viewBox
        : "0 0 109 109";
    const compTree: ComponentTreeNode | null =
      detail.strokeData && detail.strokeData.available ? detail.strokeData.componentTree : null;
    const relatedVocab = asArray(detail.linkedVocabulary);

    return (
      <div className="space-y-5">
        {/* Header row with character, badges & prev/next */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {detail.jlptLevel && (
              <JpBadge tone="blue" mono>
                {detail.jlptLevel}
              </JpBadge>
            )}
            {detail.isSupplementary && (
              <JpBadge tone="pink" mono>
                Supplementary
              </JpBadge>
            )}
            <JpBadge tone="neutral" mono>
              {detail.strokeCount} strokes
            </JpBadge>
            <MasteryBadge state={getMasteryState(masteryMap, detail.id)} compact />
          </div>
          <div className="flex items-center gap-1">
            <JpButton
              variant="ghost"
              size="sm"
              disabled={currentIdx <= 0}
              onClick={handlePrev}
              ariaLabel="Previous kanji"
            >
              <IconChevronLeft className="h-4 w-4" />
            </JpButton>
            <JpButton
              variant="ghost"
              size="sm"
              disabled={currentIdx < 0 || currentIdx >= filteredItems.length - 1}
              onClick={handleNext}
              ariaLabel="Next kanji"
            >
              <IconChevronRight className="h-4 w-4" />
            </JpButton>
          </div>
        </div>

        {/* Stroke Viewer + focal meaning */}
        <div className="flex flex-col items-center gap-3 pb-4 border-b" style={{ borderColor: "var(--jp-border)" }}>
          <KanjiStrokeViewer
            character={detail.character}
            strokes={strokes}
            viewBox={viewBox}
            componentTree={compTree}
            size="md"
          />
          <div className="text-center">
            <h2 className="text-lg font-semibold" style={{ color: "var(--jp-text)" }}>
              {detail.primaryMeaningEn ?? "—"}
            </h2>
            {asArray(detail.meanings).length > 1 && (
              <p className="mt-0.5 text-xs" style={{ color: "var(--jp-text-muted)" }}>
                {detail.meanings
                  .filter((m) => m.language === "en")
                  .map((m) => m.meaning)
                  .join(", ")}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <JpButton
              variant={bookmarked ? "subtle" : "secondary"}
              size="sm"
              onClick={() =>
                toggleBookmark({
                  entityType: "kanji",
                  entityId: detail.id,
                  label: detail.character,
                  reading: detail.primaryKunReading ?? detail.primaryOnReading ?? undefined,
                  gloss: detail.primaryMeaningEn ?? undefined,
                  courseId: level,
                })
              }
            >
              <IconBookmark className="h-3.5 w-3.5" />
              <span>{bookmarked ? "Bookmarked" : "Bookmark"}</span>
            </JpButton>

            <JpButton
              variant={isQueued ? "secondary" : "primary"}
              size="sm"
              onClick={() => {
                ensureReviewCard(`${detail.id}:meaning`, {
                  targetId: detail.id,
                  targetType: "kanji",
                  courseId: level,
                  jlptLevel: detail.jlptLevel ?? theme.level,
                  direction: "meaning",
                });
                ensureReviewCard(`${detail.id}:reading`, {
                  targetId: detail.id,
                  targetType: "kanji",
                  courseId: level,
                  jlptLevel: detail.jlptLevel ?? theme.level,
                  direction: "reading",
                });
                setQueuedNotice("Added meaning & reading cards to your FSRS review queue.");
              }}
            >
              <IconRepeat className="h-3.5 w-3.5" />
              <span>{isQueued ? "In FSRS Queue" : "Add to FSRS Queue"}</span>
            </JpButton>
          </div>
          {queuedNotice && (
            <p className="text-[11px]" style={{ color: "var(--jp-success)" }}>
              {queuedNotice}
            </p>
          )}
        </div>

        {/* Readings (prioritized common + progressive disclosure) */}
        <div className="space-y-2.5 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider mb-1" style={{ color: "var(--jp-text-subtle)" }}>
                On&apos;yomi (Common)
              </div>
              <div className="flex flex-wrap gap-1.5" lang="ja">
                {commonOn.length > 0 ? (
                  commonOn.map((r, i) => (
                    <JpBadge key={i} tone="blue">
                      {r.reading}
                    </JpBadge>
                  ))
                ) : (
                  <span style={{ color: "var(--jp-text-subtle)" }}>
                    {detail.primaryOnReading ?? "—"}
                  </span>
                )}
              </div>
            </div>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider mb-1" style={{ color: "var(--jp-text-subtle)" }}>
                Kun&apos;yomi (Common)
              </div>
              <div className="flex flex-wrap gap-1.5" lang="ja">
                {commonKun.length > 0 ? (
                  commonKun.map((r, i) => (
                    <JpBadge key={i} tone="pink">
                      {r.reading}
                    </JpBadge>
                  ))
                ) : (
                  <span style={{ color: "var(--jp-text-subtle)" }}>
                    {detail.primaryKunReading ?? "—"}
                  </span>
                )}
              </div>
            </div>
          </div>

          {(rareOn.length > 0 || rareKun.length > 0 || nanori.length > 0) && (
            <div>
              <button
                type="button"
                onClick={() => setShowRareReadings((v) => !v)}
                className="text-[11px] font-medium underline cursor-pointer"
                style={{ color: "var(--jp-blue-hi)" }}
              >
                {showRareReadings
                  ? "Hide rare & name readings"
                  : `Show rare / nanori readings (${rareOn.length + rareKun.length + nanori.length})`}
              </button>
              {showRareReadings && (
                <div className="mt-2 rounded-[6px] border p-3 space-y-2" style={{ borderColor: "var(--jp-border)", backgroundColor: "var(--jp-surface-deep)" }}>
                  {rareOn.length > 0 && (
                    <div lang="ja">
                      <span className="font-mono text-[10px] uppercase mr-2" style={{ color: "var(--jp-text-subtle)" }}>
                        Rare On:
                      </span>
                      {rareOn.map((r) => r.reading).join("、")}
                    </div>
                  )}
                  {rareKun.length > 0 && (
                    <div lang="ja">
                      <span className="font-mono text-[10px] uppercase mr-2" style={{ color: "var(--jp-text-subtle)" }}>
                        Rare Kun:
                      </span>
                      {rareKun.map((r) => r.reading).join("、")}
                    </div>
                  )}
                  {nanori.length > 0 && (
                    <div lang="ja">
                      <span className="font-mono text-[10px] uppercase mr-2" style={{ color: "var(--jp-text-subtle)" }}>
                        Nanori:
                      </span>
                      {nanori.map((r) => r.reading).join("、")}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Radical vs Visual Components */}
        <div className="space-y-2 border-t pt-4 text-xs" style={{ borderColor: "var(--jp-border)" }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
              Formal Radical vs Visual Components
            </span>
            {detail.classicalRadicalChar && (
              <span style={{ color: "var(--jp-text-muted)" }} lang="ja">
                Kangxi #{detail.classicalRadicalNumber}: {detail.classicalRadicalChar}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {formalComponents.map((c, i) => (
              <JpBadge key={`f-${i}`} tone="course">
                <span lang="ja">{c.componentChar}</span>
                <span className="opacity-70 text-[10px]">radical</span>
              </JpBadge>
            ))}
            {visualComponents.slice(0, 8).map((c, i) => (
              <JpBadge key={`v-${i}`} tone="neutral">
                <span lang="ja">{c.componentChar}</span>
                {c.position && <span className="opacity-65 text-[10px]">{c.position}</span>}
              </JpBadge>
            ))}
          </div>
        </div>

        {/* Related Vocabulary across levels */}
        {relatedVocab.length > 0 && (
          <div className="space-y-2 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
            <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
              Cumulative Related Vocabulary
            </div>
            <div className="divide-y" style={{ borderColor: "var(--jp-border)" }}>
              {relatedVocab.slice(0, 8).map((v) => (
                <Link
                  key={v.id}
                  href={jpHref(`/dictionary/vocabulary/${encodeURIComponent(v.id)}`)}
                  className="flex items-center justify-between gap-2 py-2 hover:bg-[var(--jp-surface-hover)] px-1.5 -mx-1.5 rounded-[4px]"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium" style={{ color: "var(--jp-text)" }}>
                      <RubyText text={v.headword !== v.primaryReading ? `{${v.headword}|${v.primaryReading}}` : v.headword} />
                    </div>
                    <div className="truncate text-[11px]" style={{ color: "var(--jp-text-muted)" }}>
                      {v.primaryGlossEn}
                    </div>
                  </div>
                  {v.jlptLevel && (
                    <JpBadge tone="neutral" mono>
                      {v.jlptLevel}
                    </JpBadge>
                  )}
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Similar Kanji (same radical) */}
        {asArray(detail.similarKanji?.sameRadical).length > 0 && (
          <div className="space-y-2 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
            <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
              Similar Kanji (Same Radical)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {detail.similarKanji.sameRadical.slice(0, 8).map((sim) => (
                <button
                  key={sim.id}
                  type="button"
                  onClick={() => handleSelectKanji(sim.character)}
                  className="inline-flex items-center gap-1.5 rounded-[5px] border px-2 py-1 text-xs cursor-pointer hover:border-[var(--jp-border-strong)]"
                  style={{
                    backgroundColor: "var(--jp-surface-deep)",
                    borderColor: "var(--jp-border)",
                    color: "var(--jp-text)",
                  }}
                >
                  <span className="jp-font-mincho text-base" lang="ja">{sim.character}</span>
                  <span className="text-[10px]" style={{ color: "var(--jp-text-subtle)" }}>
                    {sim.primaryMeaningEn ?? ""}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Isolated historical JLPT 4-level note */}
        <div
          className="rounded-[6px] border px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2"
          style={{
            borderColor: "var(--jp-border)",
            backgroundColor: "var(--jp-surface-deep)",
            color: "var(--jp-text-subtle)",
          }}
        >
          <span>
            {detail.historicalJlpt4Level
              ? `Legacy pre-2010 KANJIDIC2 level: ${detail.historicalJlpt4Level} (kept strictly separate from modern ${theme.level}).`
              : "No legacy pre-2010 4-level tag recorded."}
          </span>
          <Link
            href={jpHref(`/dictionary/kanji/${encodeURIComponent(detail.character)}`)}
            className="underline whitespace-nowrap"
            style={{ color: "var(--jp-blue-hi)" }}
          >
            Canonical page
          </Link>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <CourseHeader
        level={level}
        activeTab="kanji"
        title={`${theme.title} Kanji Browser`}
        subtitle={`${total.toLocaleString()} indexed characters with interactive KanjiVG stroke order and cross-level vocabulary.`}
      />

      {/* Search & filters */}
      <JpSurface padding="sm" className="mb-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <span
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2"
              style={{ color: "var(--jp-text-subtle)" }}
            >
              <IconSearch className="h-4 w-4" />
            </span>
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search kanji, meaning, or reading…"
              className="min-h-[40px] w-full rounded-[6px] border pl-9 pr-3 text-sm"
              style={{
                backgroundColor: "var(--jp-surface-deep)",
                borderColor: "var(--jp-border)",
                color: "var(--jp-text)",
              }}
            />
          </div>

          <input
            type="text"
            value={radicalFilter}
            onChange={(e) => {
              setRadicalFilter(e.target.value);
              setPage(1);
            }}
            placeholder="Radical # or char"
            className="min-h-[40px] w-36 rounded-[6px] border px-3 text-sm"
            style={{
              backgroundColor: "var(--jp-surface-deep)",
              borderColor: "var(--jp-border)",
              color: "var(--jp-text)",
            }}
          />

          <select
            value={strokePreset}
            onChange={(e) => {
              setStrokePreset(Number(e.target.value));
              setPage(1);
            }}
            aria-label="Filter by stroke count"
            className="min-h-[40px] rounded-[6px] border px-3 text-sm"
            style={{
              backgroundColor: "var(--jp-surface-deep)",
              borderColor: "var(--jp-border)",
              color: "var(--jp-text)",
            }}
          >
            {STROKE_FILTERS.map((f, i) => (
              <option key={f.label} value={i}>
                {f.label}
              </option>
            ))}
          </select>

          <select
            value={suppFilter}
            onChange={(e) => setSuppFilter(e.target.value as "all" | "core" | "supp")}
            aria-label="Filter by supplementary status"
            className="min-h-[40px] rounded-[6px] border px-3 text-sm"
            style={{
              backgroundColor: "var(--jp-surface-deep)",
              borderColor: "var(--jp-border)",
              color: "var(--jp-text)",
            }}
          >
            <option value="all">Core + Supplementary</option>
            <option value="core">Core only</option>
            <option value="supp">Supplementary only</option>
          </select>

          <div className="flex items-center gap-1 ml-auto">
            <JpButton
              variant={viewMode === "grid" ? "subtle" : "ghost"}
              size="sm"
              onClick={() => setViewMode("grid")}
            >
              Grid
            </JpButton>
            <JpButton
              variant={viewMode === "list" ? "subtle" : "ghost"}
              size="sm"
              onClick={() => setViewMode("list")}
            >
              List
            </JpButton>
          </div>
        </div>
      </JpSurface>

      {error && (
        <JpEmptyState glyph="漢字" title="Could not load kanji" description={error} />
      )}

      {!error && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left grid/list */}
          <div className="lg:col-span-7 space-y-4">
            {loading ? (
              <div className="py-16 text-center text-sm" style={{ color: "var(--jp-text-subtle)" }}>
                Loading {theme.level} kanji…
              </div>
            ) : filteredItems.length === 0 ? (
              <JpEmptyState
                glyph="無"
                title="No matching kanji"
                description="Try clearing your search or widening the stroke filter."
              />
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
                {filteredItems.map((k) => {
                  const selected = selectedChar === k.character;
                  const state = getMasteryState(masteryMap, k.id);
                  return (
                    <button
                      key={k.id}
                      type="button"
                      onClick={() => handleSelectKanji(k.character)}
                      className="relative flex flex-col items-center rounded-[8px] border p-3 transition-colors cursor-pointer hover:border-[var(--jp-border-strong)]"
                      style={{
                        backgroundColor: selected ? "var(--jp-blue-soft)" : "var(--jp-surface)",
                        borderColor: selected ? theme.accentVar : "var(--jp-border)",
                      }}
                    >
                      {k.isSupplementary && (
                        <span
                          className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: "var(--jp-pink)" }}
                          title="Supplementary kanji"
                        />
                      )}
                      {state === "mastered" && (
                        <span
                          className="absolute left-1.5 top-1.5 h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: "var(--jp-success)" }}
                          title="Mastered"
                        />
                      )}
                      <span
                        className="jp-font-mincho text-3xl leading-none"
                        style={{ color: "var(--jp-text)" }}
                        lang="ja"
                      >
                        {k.character}
                      </span>
                      <span
                        className="mt-2 line-clamp-1 text-[10px]"
                        style={{ color: "var(--jp-text-muted)" }}
                      >
                        {k.primaryMeaningEn ?? "—"}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <JpSurface padding="none" className="divide-y">
                {filteredItems.map((k) => {
                  const selected = selectedChar === k.character;
                  return (
                    <button
                      key={k.id}
                      type="button"
                      onClick={() => handleSelectKanji(k.character)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors cursor-pointer hover:bg-[var(--jp-surface-hover)]"
                      style={{
                        backgroundColor: selected ? "var(--jp-blue-soft)" : undefined,
                      }}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="jp-font-mincho text-2xl w-9 text-center shrink-0" style={{ color: "var(--jp-text)" }} lang="ja">
                          {k.character}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium truncate" style={{ color: "var(--jp-text)" }}>
                              {k.primaryMeaningEn ?? "—"}
                            </span>
                            {k.isSupplementary && <JpBadge tone="pink">Supp</JpBadge>}
                          </div>
                          <div className="text-xs truncate" style={{ color: "var(--jp-text-subtle)" }}>
                            On: {k.primaryOnReading ?? "—"} · Kun: {k.primaryKunReading ?? "—"} · {k.strokeCount} strokes
                          </div>
                        </div>
                      </div>
                      <MasteryBadge state={getMasteryState(masteryMap, k.id)} compact />
                    </button>
                  );
                })}
              </JpSurface>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2 text-xs" style={{ color: "var(--jp-text-muted)" }}>
                <span>
                  Page <strong className="font-mono text-[var(--jp-text)]">{page}</strong> of{" "}
                  <strong className="font-mono text-[var(--jp-text)]">{totalPages}</strong> ({total} total)
                </span>
                <div className="flex items-center gap-1.5">
                  <JpButton
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Prev
                  </JpButton>
                  <JpButton
                    variant="secondary"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </JpButton>
                </div>
              </div>
            )}
          </div>

          {/* Right sticky Digital Kanji Study Sheet (desktop) */}
          <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-20">
            <JpSurface padding="md" tone="notebook">
              {renderStudySheet()}
            </JpSurface>
          </aside>
        </div>
      )}

      {/* Mobile Drawer Study Sheet */}
      <JpModalDrawer
        open={mobileDrawerOpen}
        onClose={() => setMobileDrawerOpen(false)}
        title={selectedChar ? `Kanji Study Sheet — ${selectedChar}` : "Kanji Study Sheet"}
        side="bottom"
      >
        <div className="p-4">{renderStudySheet()}</div>
      </JpModalDrawer>
    </div>
  );
}
