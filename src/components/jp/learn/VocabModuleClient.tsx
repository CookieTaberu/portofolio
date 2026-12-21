"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useJpPlatform } from "@/context/JpPlatformContext";
import { conjugate } from "@/lib/jp/engine";
import {
  JpBadge,
  JpButton,
  JpEmptyState,
  JpModalDrawer,
  JpSurface,
  MasteryBadge,
  RubyText,
  IconBookmark,
  IconRepeat,
  IconSearch,
} from "@/components/jp/ui";
import { CourseHeader } from "./CourseHeader";
import {
  COURSE_THEMES,
  PART_OF_SPEECH_PRESETS,
  asArray,
  fetchJpJson,
  getMasteryState,
  type JlptCourseSlug,
} from "./course-meta";
import type { VocabularyDetailDto, VocabularySummaryDto } from "@/lib/jp/queries";

interface VocabListResponse {
  items?: VocabularySummaryDto[];
  total?: number;
  limit?: number;
  offset?: number;
}

const CONJUGATION_CLASSES = new Set([
  "ichidan",
  "godan-u",
  "godan-ku",
  "godan-gu",
  "godan-su",
  "godan-tsu",
  "godan-nu",
  "godan-bu",
  "godan-mu",
  "godan-ru",
  "godan-iku",
  "suru",
  "kuru",
  "adj-i",
  "adj-na",
  "copula",
]);

export function VocabModuleClient({ level }: { level: JlptCourseSlug }) {
  const {
    jpHref,
    masteryMap,
    showRomaji,
    isBookmarked,
    toggleBookmark,
    ensureReviewCard,
    reviewCards,
  } = useJpPlatform();

  const theme = COURSE_THEMES[level];
  const [mode, setMode] = useState<"current" | "cumulative">("current");
  const [query, setQuery] = useState("");
  const [posFilter, setPosFilter] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 36;

  const [items, setItems] = useState<VocabularySummaryDto[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<VocabularyDetailDto | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [showAllSenses, setShowAllSenses] = useState(false);
  const [queuedNotice, setQueuedNotice] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({
      level: theme.level,
      mode,
      limit: String(pageSize),
      offset: String((page - 1) * pageSize),
    });
    if (query.trim()) params.set("q", query.trim());
    if (posFilter) params.set("pos", posFilter);

    const timer = window.setTimeout(() => {
      fetchJpJson<VocabListResponse | VocabularySummaryDto[]>(
        `/api/jp/vocabulary?${params.toString()}`,
        controller.signal
      )
        .then((res) => {
          const list = Array.isArray(res) ? res : asArray<VocabularySummaryDto>(res.items);
          setItems(list);
          setTotal(Array.isArray(res) ? list.length : (res.total ?? list.length));
          setLoading(false);
        })
        .catch((err: unknown) => {
          if ((err as { name?: string })?.name === "AbortError") return;
          setError(err instanceof Error ? err.message : "Could not load vocabulary.");
          setLoading(false);
        });
    }, 120);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [theme.level, mode, page, query, posFilter]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    const controller = new AbortController();
    setDetailLoading(true);
    setShowAllSenses(false);
    setQueuedNotice(false);

    fetchJpJson<VocabularyDetailDto>(
      `/api/jp/vocabulary/${encodeURIComponent(selectedId)}`,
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

  const filteredItems = useMemo(() => {
    if (!posFilter) return items;
    return items.filter((v) =>
      asArray<string>(v.pos).some((p) => p.toLowerCase().startsWith(posFilter.toLowerCase())) ||
      (v.verbClass ?? "").toLowerCase().includes(posFilter.toLowerCase())
    );
  }, [items, posFilter]);

  const conjugations = useMemo(() => {
    const serverForms = asArray(detail?.conjugations);
    if (serverForms.length > 0) {
      return serverForms.filter((f) =>
        ["polite", "negative", "past", "te", "potential", "volitional"].includes(f.form)
      );
    }
    if (!detail?.verbClass || !CONJUGATION_CLASSES.has(detail.verbClass)) return [];
    try {
      const forms = conjugate(
        detail.headword,
        detail.primaryReading,
        detail.verbClass as Parameters<typeof conjugate>[2]
      );
      return forms.filter((f) =>
        ["polite", "negative", "past", "te", "potential", "volitional"].includes(f.form)
      );
    } catch {
      return [];
    }
  }, [detail]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <CourseHeader
        level={level}
        activeTab="vocabulary"
        title={`${theme.title} Vocabulary`}
        subtitle={
          mode === "current"
            ? `${total.toLocaleString()} curated ${theme.level} vocabulary entries.`
            : `${total.toLocaleString()} cumulative entries up through ${theme.level}.`
        }
        rightSlot={
          <div className="flex items-center gap-1 rounded-[6px] border p-0.5" style={{ borderColor: "var(--jp-border)", backgroundColor: "var(--jp-sidebar)" }}>
            <JpButton
              variant={mode === "current" ? "subtle" : "ghost"}
              size="sm"
              onClick={() => {
                setMode("current");
                setPage(1);
              }}
            >
              Current ({theme.level})
            </JpButton>
            <JpButton
              variant={mode === "cumulative" ? "subtle" : "ghost"}
              size="sm"
              onClick={() => {
                setMode("cumulative");
                setPage(1);
              }}
            >
              Cumulative
            </JpButton>
          </div>
        }
      />

      {/* Search & POS filter */}
      <JpSurface padding="sm" className="mb-5 flex flex-wrap items-center gap-2.5">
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
            placeholder="Search word, reading, or English meaning…"
            className="min-h-[40px] w-full rounded-[6px] border pl-9 pr-3 text-sm"
            style={{
              backgroundColor: "var(--jp-surface-deep)",
              borderColor: "var(--jp-border)",
              color: "var(--jp-text)",
            }}
          />
        </div>
        <select
          value={posFilter}
          onChange={(e) => {
            setPosFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by part of speech"
          className="min-h-[40px] rounded-[6px] border px-3 text-sm"
          style={{
            backgroundColor: "var(--jp-surface-deep)",
            borderColor: "var(--jp-border)",
            color: "var(--jp-text)",
          }}
        >
          {PART_OF_SPEECH_PRESETS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </JpSurface>

      {error && <JpEmptyState glyph="語彙" title="Could not load vocabulary" description={error} />}

      {!error && loading && (
        <div className="py-16 text-center text-sm" style={{ color: "var(--jp-text-subtle)" }}>
          Loading vocabulary…
        </div>
      )}

      {!error && !loading && filteredItems.length === 0 && (
        <JpEmptyState
          glyph="無"
          title="No matching words"
          description="Try broadening your search query or switching to Cumulative mode."
        />
      )}

      {!error && !loading && filteredItems.length > 0 && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((v) => {
              const state = getMasteryState(masteryMap, v.id);
              const bookmarked = isBookmarked("vocab", v.id);
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedId(v.id)}
                  className="flex flex-col justify-between gap-2 rounded-[8px] border p-4 text-left transition-colors cursor-pointer hover:border-[var(--jp-border-strong)] hover:bg-[var(--jp-surface-hover)]"
                  style={{
                    backgroundColor: "var(--jp-surface)",
                    borderColor: "var(--jp-border)",
                  }}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className="jp-font-mincho text-xl font-medium"
                        style={{ color: "var(--jp-text)" }}
                        lang="ja"
                      >
                        <RubyText
                          text={
                            v.headword !== v.primaryReading
                              ? `{${v.headword}|${v.primaryReading}}`
                              : v.headword
                          }
                        />
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {bookmarked && (
                          <span style={{ color: "var(--jp-pink)" }}>
                            <IconBookmark className="h-3.5 w-3.5" />
                          </span>
                        )}
                        {v.jlptLevel && (
                          <JpBadge tone="neutral" mono>
                            {v.jlptLevel}
                          </JpBadge>
                        )}
                      </div>
                    </div>
                    <div className="mt-0.5 text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                      <span lang="ja">{v.primaryReading}</span>
                      {showRomaji && v.romaji && <span className="ml-2 font-mono">{v.romaji}</span>}
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                      {v.primaryGlossEn}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: "var(--jp-border)" }}>
                    <span className="font-mono text-[10px] truncate" style={{ color: "var(--jp-text-subtle)" }}>
                      {v.verbClass ?? (asArray(v.pos).slice(0, 2).join(", ") || "vocab")}
                    </span>
                    <MasteryBadge state={state} compact />
                  </div>
                </button>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between text-xs" style={{ color: "var(--jp-text-muted)" }}>
              <span>
                Page <strong className="font-mono text-[var(--jp-text)]">{page}</strong> of{" "}
                <strong className="font-mono text-[var(--jp-text)]">{totalPages}</strong>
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
        </>
      )}

      {/* Notebook-inspired Vocabulary Detail Drawer */}
      <JpModalDrawer
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        title={detail?.headword ?? "Vocabulary Entry"}
        subtitle={detail?.primaryReading}
        widthClass="w-[min(94vw,460px)]"
      >
        <div className="p-5 jp-platform-notebook min-h-full space-y-5">
          {detailLoading || !detail ? (
            <div className="py-16 text-center text-xs" style={{ color: "var(--jp-text-subtle)" }}>
              Loading full JMdict entry…
            </div>
          ) : (
            <>
              <div className="space-y-2 border-b pb-4" style={{ borderColor: "var(--jp-border)" }}>
                <div className="flex flex-wrap items-center gap-1.5">
                  {detail.jlptLevel && <JpBadge tone="blue" mono>{detail.jlptLevel}</JpBadge>}
                  {detail.isCommon && <JpBadge tone="success" mono>Common</JpBadge>}
                  {detail.verbClass && <JpBadge tone="pink" mono>{detail.verbClass}</JpBadge>}
                  <MasteryBadge state={getMasteryState(masteryMap, detail.id)} compact />
                </div>
                <div className="jp-font-mincho text-4xl font-medium" style={{ color: "var(--jp-text)" }} lang="ja">
                  <RubyText
                    text={
                      detail.headword !== detail.primaryReading
                        ? `{${detail.headword}|${detail.primaryReading}}`
                        : detail.headword
                    }
                  />
                </div>
                <div className="text-sm" style={{ color: "var(--jp-text-muted)" }}>
                  <span lang="ja">{detail.primaryReading}</span>
                  {showRomaji && detail.romaji && (
                    <span className="ml-2 font-mono text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                      ({detail.romaji})
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <JpButton
                    variant={isBookmarked("vocab", detail.id) ? "subtle" : "secondary"}
                    size="sm"
                    onClick={() =>
                      toggleBookmark({
                        entityType: "vocab",
                        entityId: detail.id,
                        label: detail.headword,
                        reading: detail.primaryReading,
                        gloss: detail.primaryGlossEn,
                        courseId: level,
                      })
                    }
                  >
                    <IconBookmark className="h-3.5 w-3.5" />
                    <span>{isBookmarked("vocab", detail.id) ? "Saved" : "Bookmark"}</span>
                  </JpButton>
                  <JpButton
                    variant={reviewCards[`${detail.id}:recognition`] ? "secondary" : "primary"}
                    size="sm"
                    onClick={() => {
                      ensureReviewCard(`${detail.id}:recognition`, {
                        targetId: detail.id,
                        targetType: "vocab",
                        courseId: level,
                        jlptLevel: detail.jlptLevel ?? theme.level,
                        direction: "recognition",
                      });
                      ensureReviewCard(`${detail.id}:recall`, {
                        targetId: detail.id,
                        targetType: "vocab",
                        courseId: level,
                        jlptLevel: detail.jlptLevel ?? theme.level,
                        direction: "recall",
                      });
                      setQueuedNotice(true);
                    }}
                  >
                    <IconRepeat className="h-3.5 w-3.5" />
                    <span>{reviewCards[`${detail.id}:recognition`] ? "In FSRS Queue" : "Add to FSRS"}</span>
                  </JpButton>
                </div>
                {queuedNotice && (
                  <p className="text-[11px]" style={{ color: "var(--jp-success)" }}>
                    Recognition & recall cards queued for spaced repetition.
                  </p>
                )}
              </div>

              {/* Primary curriculum sense + expandable JMdict senses */}
              <div className="space-y-2.5">
                <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                  Primary Curriculum Sense
                </div>
                <p className="text-sm font-medium leading-relaxed" style={{ color: "var(--jp-text)" }}>
                  {detail.primaryGlossEn}
                </p>

                {asArray(detail.senses).length > 0 && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowAllSenses((v) => !v)}
                      className="text-xs font-medium underline cursor-pointer"
                      style={{ color: "var(--jp-blue-hi)" }}
                    >
                      {showAllSenses
                        ? "Hide full JMdict senses"
                        : `Expand all ${detail.senses.length} JMdict sense${detail.senses.length === 1 ? "" : "s"}`}
                    </button>
                    {showAllSenses && (
                      <ol className="mt-2.5 space-y-2 text-xs">
                        {detail.senses.map((s) => (
                          <li
                            key={s.senseIndex}
                            className="rounded-[6px] border p-2.5 space-y-1"
                            style={{
                              borderColor: "var(--jp-border)",
                              backgroundColor: "var(--jp-surface-deep)",
                            }}
                          >
                            <div className="flex flex-wrap gap-1">
                              <span className="font-mono text-[10px]" style={{ color: "var(--jp-text-subtle)" }}>
                                #{s.senseIndex + 1}
                              </span>
                              {asArray(s.pos).map((p, idx) => (
                                <JpBadge key={idx} tone="neutral" mono>
                                  {p}
                                </JpBadge>
                              ))}
                              {s.isCurriculumSense && <JpBadge tone="blue">Curriculum</JpBadge>}
                            </div>
                            <div style={{ color: "var(--jp-text)" }}>
                              {asArray(s.glossesEn).join("; ")}
                            </div>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                )}
              </div>

              {/* Quick verb conjugation preview */}
              {conjugations.length > 0 && (
                <div className="space-y-2 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                      Quick Conjugation Preview
                    </span>
                    <Link
                      href={jpHref("/conjugation")}
                      className="text-[11px] underline"
                      style={{ color: "var(--jp-blue-hi)" }}
                    >
                      All 16 forms
                    </Link>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {conjugations.map((c) => (
                      <div
                        key={c.form}
                        className="rounded-[6px] border px-2.5 py-2"
                        style={{ borderColor: "var(--jp-border)", backgroundColor: "var(--jp-surface-deep)" }}
                      >
                        <div className="text-[10px]" style={{ color: "var(--jp-text-subtle)" }}>
                          {c.label}
                        </div>
                        <div className="mt-0.5 font-medium" style={{ color: "var(--jp-text)" }} lang="ja">
                          {c.surface}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Linked Kanji Cards */}
              {asArray(detail.linkedKanji).length > 0 && (
                <div className="space-y-2 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
                  <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                    Linked Kanji
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {detail.linkedKanji.map((k) => (
                      <Link
                        key={k.id}
                        href={jpHref(`/dictionary/kanji/${encodeURIComponent(k.character)}`)}
                        className="flex items-center gap-2 rounded-[6px] border px-3 py-2 transition-colors hover:border-[var(--jp-border-strong)]"
                        style={{ borderColor: "var(--jp-border)", backgroundColor: "var(--jp-surface-deep)" }}
                      >
                        <span className="jp-font-mincho text-xl" lang="ja">{k.character}</span>
                        <div className="text-[10px]">
                          <div style={{ color: "var(--jp-text)" }}>{k.primaryMeaningEn ?? "—"}</div>
                          {k.jlptLevel && <div className="font-mono" style={{ color: "var(--jp-text-subtle)" }}>{k.jlptLevel}</div>}
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {/* Tatoeba Examples */}
              {asArray(detail.examples).length > 0 && (
                <div className="space-y-2.5 border-t pt-4" style={{ borderColor: "var(--jp-border)" }}>
                  <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                    Example Sentences (Tatoeba)
                  </div>
                  {detail.examples.slice(0, 4).map((ex) => (
                    <div key={ex.id} className="text-xs space-y-0.5">
                      <div style={{ color: "var(--jp-text)" }}>
                        <RubyText text={ex.furiganaText ?? ex.japaneseText} />
                      </div>
                      <div style={{ color: "var(--jp-text-muted)" }}>{ex.englishText}</div>
                      {ex.tatoebaId && (
                        <a
                          href={`https://tatoeba.org/en/sentences/show/${ex.tatoebaId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block font-mono text-[10px] underline"
                          style={{ color: "var(--jp-text-subtle)" }}
                        >
                          tatoeba.org/sentences/show/{ex.tatoebaId}
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t pt-3" style={{ borderColor: "var(--jp-border)" }}>
                <JpButton
                  variant="ghost"
                  size="sm"
                  fullWidth
                  href={jpHref(`/dictionary/vocabulary/${encodeURIComponent(detail.id)}`)}
                >
                  Open Full Canonical Dictionary Entry
                </JpButton>
              </div>
            </>
          )}
        </div>
      </JpModalDrawer>
    </div>
  );
}
