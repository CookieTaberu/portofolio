"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CourseTag,
  IconBookmark,
  IconClock,
  JpBadge,
  JpButton,
  JpEmptyState,
  JpSurface,
  RubyText,
} from "@/components/jp/ui";
import { useJpPlatform } from "@/context/JpPlatformContext";
import { conjugate, type ConjugationForm, type VerbClass } from "@/lib/jp/engine";
import { ToolPageHeader } from "./ToolPageHeader";
import { jlptToCourseId } from "./tool-utils";
import type { ExampleSentenceDTO, JlptLevel, VocabularyDetailDTO } from "@/lib/jp/db/types";

interface VocabApiResponse extends VocabularyDetailDTO {
  linkedKanji?: Array<{
    id: string;
    character: string;
    primaryMeaningEn: string | null;
    jlptLevel: JlptLevel | null;
  }>;
  conjugations?: Array<{
    form: ConjugationForm;
    label: string;
    surface: string;
    reading: string;
    ruleSteps: string[];
    exceptionNote?: string;
  }>;
}

const CONJUGATABLE_CLASSES = new Set<string>([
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

export function VocabularyDetailClient({ rawId }: { rawId: string }) {
  const decoded = decodeURIComponent(rawId);
  const { jpHref, isBookmarked, toggleBookmark, ensureReviewCard, reviewCards, hydrated } =
    useJpPlatform();

  const [data, setData] = useState<VocabApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAllConjugations, setShowAllConjugations] = useState(true);
  const [queuedNotice, setQueuedNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(`/api/jp/vocabulary/${encodeURIComponent(decoded)}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error(`Vocabulary entry not found (${res.status}).`);
        const json = (await res.json()) as { vocabulary?: VocabApiResponse } & VocabApiResponse;
        if (!cancelled) setData(json.vocabulary ?? json);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load entry.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [decoded]);

  const conjugations = useMemo(() => {
    if (!data) return [];
    if (data.conjugations && data.conjugations.length > 0) return data.conjugations;
    if (!data.verbClass) return [];
    const engineClass = data.verbClass === "adj-ix" ? "adj-i" : data.verbClass;
    if (!CONJUGATABLE_CLASSES.has(engineClass)) return [];
    try {
      return conjugate(data.headword, data.primaryReading || data.headword, engineClass as VerbClass);
    } catch {
      return [];
    }
  }, [data]);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        <ToolPageHeader
          eyebrow="Vocabulary Entry"
          japaneseLabel="語彙"
          title="Loading entry..."
          backHref={jpHref("/dictionary?type=vocab")}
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
          eyebrow="Vocabulary Entry"
          japaneseLabel="語彙"
          title={decoded}
          backHref={jpHref("/dictionary?type=vocab")}
          backLabel="Back to Dictionary"
        />
        <JpEmptyState
          glyph="語彙"
          title="Vocabulary entry unavailable"
          description={error ?? `No JMdict entry matched “${decoded}”.`}
          action={
            <JpButton href={jpHref("/dictionary?type=vocab")} variant="secondary" size="sm">
              Search Vocabulary
            </JpButton>
          }
        />
      </div>
    );
  }

  const cardId = `vocab:${data.id}:meaning`;
  const bookmarked = hydrated && isBookmarked("vocab", data.id);
  const inQueue = hydrated && Boolean(reviewCards[cardId]);
  const curated = Boolean(data.isJlptCore || data.jlptLevel);

  const handleQueue = () => {
    ensureReviewCard(cardId, {
      targetId: data.id,
      targetType: "vocab",
      courseId: jlptToCourseId(data.jlptLevel),
      jlptLevel: data.jlptLevel,
      direction: "Vocab Reading",
    });
    setQueuedNotice(`Added “${data.headword}” to your FSRS review queue.`);
    window.setTimeout(() => setQueuedNotice(null), 2600);
  };

  const examples: ExampleSentenceDTO[] = data.examples ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <ToolPageHeader
        eyebrow="Canonical JMdict Vocabulary Entry"
        japaneseLabel="語彙詳細"
        title={data.headword}
        description={`${data.primaryReading}${data.romaji ? ` · ${data.romaji}` : ""} — ${data.primaryGlossEn}`}
        backHref={jpHref("/dictionary?type=vocab")}
        backLabel="Back to Dictionary"
        actions={
          <>
            <JpButton
              variant={bookmarked ? "subtle" : "secondary"}
              size="sm"
              ariaPressed={bookmarked}
              onClick={() =>
                toggleBookmark({
                  entityType: "vocab",
                  entityId: data.id,
                  label: data.headword,
                  reading: data.primaryReading,
                  gloss: data.primaryGlossEn,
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

      {/* Primary Overview Card */}
      <JpSurface padding="lg" className="mb-6">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          {data.jlptLevel && <CourseTag courseId={jlptToCourseId(data.jlptLevel)} />}
          <JpBadge tone={curated ? "blue" : "neutral"}>
            {curated ? "Curated JLPT (OpenJLPT)" : "General Dictionary (JMdict)"}
          </JpBadge>
          {data.isCommon && <JpBadge tone="success">Common</JpBadge>}
          {data.verbClass && (
            <JpBadge tone="pink" mono>
              {data.verbClass}
            </JpBadge>
          )}
          {data.transitivity && data.transitivity !== "none" && (
            <JpBadge tone="neutral">{data.transitivity}</JpBadge>
          )}
          {data.jmdictId && (
            <span className="font-mono text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
              JMdict #{data.jmdictId}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-baseline gap-4 mb-5">
          <div
            className="jp-font-mincho text-4xl font-semibold tracking-wide sm:text-5xl"
            style={{ color: "var(--jp-text)" }}
            lang="ja"
          >
            {data.headword}
          </div>
          <div className="text-xl" style={{ color: "var(--jp-blue-hi)" }} lang="ja">
            {data.primaryReading}
          </div>
        </div>

        {/* Written forms & readings with restrictions */}
        <div className="grid grid-cols-1 gap-4 border-t pt-4 md:grid-cols-2" style={{ borderColor: "var(--jp-border)" }}>
          <div>
            <h2
              className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: "var(--jp-text-subtle)" }}
            >
              Written Forms ({data.writtenForms?.length ?? 0})
            </h2>
            {data.writtenForms && data.writtenForms.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {data.writtenForms.map((wf, idx) => (
                  <div
                    key={`wf-${idx}`}
                    className="rounded-[6px] border px-2.5 py-1 text-sm"
                    style={{
                      backgroundColor: wf.isPrimary ? "var(--jp-blue-soft)" : "var(--jp-surface-deep)",
                      borderColor: wf.isPrimary
                        ? "color-mix(in srgb, var(--jp-blue-hi) 32%, transparent)"
                        : "var(--jp-border)",
                      color: "var(--jp-text)",
                    }}
                    lang="ja"
                  >
                    <span className="jp-font-mincho font-medium">{wf.writtenForm}</span>
                    {wf.info?.length > 0 && (
                      <span className="ml-1.5 font-mono text-[10px]" style={{ color: "var(--jp-text-subtle)" }}>
                        [{wf.info.join(", ")}]
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <span className="text-xs" style={{ color: "var(--jp-text-subtle)" }}>
                Kana-only / no kanji written forms recorded.
              </span>
            )}
          </div>

          <div>
            <h2
              className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: "var(--jp-text-subtle)" }}
            >
              Readings &amp; Restrictions ({data.readings?.length ?? 0})
            </h2>
            <div className="space-y-1.5">
              {(data.readings ?? []).map((rd, idx) => (
                <div
                  key={`rd-${idx}`}
                  className="flex flex-wrap items-center gap-2 rounded-[6px] border px-2.5 py-1.5 text-xs"
                  style={{
                    backgroundColor: rd.isPrimary ? "var(--jp-blue-soft)" : "var(--jp-surface-deep)",
                    borderColor: "var(--jp-border)",
                  }}
                >
                  <span className="font-medium text-sm" style={{ color: "var(--jp-text)" }} lang="ja">
                    {rd.reading}
                  </span>
                  {rd.noKanji && <JpBadge tone="neutral">no-kanji</JpBadge>}
                  {rd.restrict && rd.restrict.length > 0 && (
                    <span style={{ color: "var(--jp-warn)" }}>
                      only for: <span lang="ja">{rd.restrict.join(", ")}</span>
                    </span>
                  )}
                  {rd.info && rd.info.length > 0 && (
                    <span className="font-mono text-[10px]" style={{ color: "var(--jp-text-subtle)" }}>
                      [{rd.info.join(", ")}]
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </JpSurface>

      {/* ALL Distinct Senses (never flattened!) */}
      <JpSurface padding="md" className="mb-6">
        <h2
          className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
          style={{ color: "var(--jp-text-subtle)" }}
        >
          Distinct Dictionary Senses ({data.senses?.length ?? 0})
        </h2>
        <ol className="divide-y" style={{ borderColor: "var(--jp-border)" }}>
          {(data.senses ?? []).map((sense, idx) => (
            <li
              key={`sense-${idx}`}
              className="py-3.5 first:pt-1 last:pb-1 space-y-1.5"
              style={{ borderColor: "var(--jp-border)" }}
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="mr-1 font-mono text-xs font-semibold tabular-nums"
                  style={{ color: "var(--jp-text-subtle)" }}
                >
                  {idx + 1}.
                </span>
                {sense.isCurriculumSense && <JpBadge tone="blue">Curriculum sense</JpBadge>}
                {(sense.pos ?? []).map((p, i) => (
                  <JpBadge key={`pos-${i}`} tone="neutral" mono>
                    {p}
                  </JpBadge>
                ))}
                {(sense.misc ?? []).map((m, i) => (
                  <JpBadge key={`misc-${i}`} tone="pink">
                    {m}
                  </JpBadge>
                ))}
                {(sense.field ?? []).map((f, i) => (
                  <JpBadge key={`field-${i}`} tone="success">
                    {f}
                  </JpBadge>
                ))}
                {(sense.dial ?? []).map((d, i) => (
                  <JpBadge key={`dial-${i}`} tone="warn">
                    {d}
                  </JpBadge>
                ))}
              </div>
              <p className="pl-5 text-sm font-medium leading-relaxed" style={{ color: "var(--jp-text)" }}>
                {(sense.glossesEn ?? []).join("; ")}
              </p>
              {(sense.infoNote || sense.stagk?.length > 0 || sense.stagr?.length > 0 || sense.xref?.length > 0 || sense.ant?.length > 0) && (
                <div className="flex flex-wrap gap-x-4 gap-y-1 pl-5 text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                  {sense.infoNote && <span>Note: {sense.infoNote}</span>}
                  {sense.stagk?.length > 0 && (
                    <span>Applies to kanji: <span lang="ja">{sense.stagk.join(", ")}</span></span>
                  )}
                  {sense.stagr?.length > 0 && (
                    <span>Applies to reading: <span lang="ja">{sense.stagr.join(", ")}</span></span>
                  )}
                  {sense.xref?.length > 0 && (
                    <span>See also: <span lang="ja">{sense.xref.join(", ")}</span></span>
                  )}
                  {sense.ant?.length > 0 && (
                    <span>Antonym: <span lang="ja">{sense.ant.join(", ")}</span></span>
                  )}
                </div>
              )}
            </li>
          ))}
        </ol>
        <p className="mt-3 border-t pt-2.5 text-[11px]" style={{ borderColor: "var(--jp-border)", color: "var(--jp-text-subtle)" }}>
          JMdict 2025-03-29 contains English glosses only (0 Indonesian gloss entries; future-ready schema).
        </p>
      </JpSurface>

      {/* Live 16-Form Conjugation Table */}
      {conjugations.length > 0 && (
        <JpSurface padding="md" className="mb-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2
                className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
                style={{ color: "var(--jp-text-subtle)" }}
              >
                Conjugation Table (16 Forms)
              </h2>
              {data.verbClass && (
                <JpBadge tone="pink" mono>
                  {data.verbClass}
                </JpBadge>
              )}
            </div>
            <JpButton
              size="sm"
              variant="ghost"
              onClick={() => setShowAllConjugations((v) => !v)}
            >
              {showAllConjugations ? "Collapse" : "Expand all"}
            </JpButton>
          </div>
          {showAllConjugations && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b" style={{ borderColor: "var(--jp-border)", color: "var(--jp-text-subtle)" }}>
                    <th className="py-2 pr-3 font-mono text-[10px] uppercase tracking-wider">Form</th>
                    <th className="py-2 pr-3 font-mono text-[10px] uppercase tracking-wider">Surface</th>
                    <th className="py-2 pr-3 font-mono text-[10px] uppercase tracking-wider">Reading</th>
                    <th className="py-2 font-mono text-[10px] uppercase tracking-wider">Rule</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--jp-border)" }}>
                  {conjugations.map((c) => (
                    <tr key={c.form} style={{ borderColor: "var(--jp-border)" }}>
                      <td className="py-2 pr-3 font-medium whitespace-nowrap" style={{ color: "var(--jp-text-muted)" }}>
                        {c.label}
                      </td>
                      <td className="py-2 pr-3 jp-font-mincho text-sm font-semibold whitespace-nowrap" style={{ color: "var(--jp-text)" }} lang="ja">
                        {c.surface}
                      </td>
                      <td className="py-2 pr-3 whitespace-nowrap" style={{ color: "var(--jp-text-muted)" }} lang="ja">
                        {c.reading}
                      </td>
                      <td className="py-2 text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                        {c.ruleSteps.join(" → ")}
                        {c.exceptionNote && (
                          <span className="ml-2 font-medium" style={{ color: "var(--jp-warn)" }}>
                            ({c.exceptionNote})
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </JpSurface>
      )}

      {/* Linked Kanji Cards */}
      {(() => {
        const linkedKanjiList = data.linkedKanji ?? data.kanji ?? [];
        if (linkedKanjiList.length === 0) return null;
        return (
        <JpSurface padding="md" className="mb-6">
          <h2
            className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: "var(--jp-text-subtle)" }}
          >
            Kanji in This Word ({linkedKanjiList.length})
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {linkedKanjiList.map((k) => (
              <Link
                key={k.id}
                href={jpHref(`/dictionary/kanji/${encodeURIComponent(k.character)}`)}
                className="flex items-center gap-3 rounded-[8px] border px-3.5 py-2.5 transition-colors hover:border-[var(--jp-border-strong)] hover:bg-[var(--jp-surface-hover)]"
                style={{
                  borderColor: "var(--jp-border)",
                  backgroundColor: "var(--jp-surface-deep)",
                }}
              >
                <span className="jp-font-mincho text-3xl leading-none" style={{ color: "var(--jp-text)" }} lang="ja">
                  {k.character}
                </span>
                <div className="space-y-0.5">
                  <div className="text-xs font-medium" style={{ color: "var(--jp-text)" }}>
                    {k.primaryMeaningEn || "Kanji sheet"}
                  </div>
                  {k.jlptLevel && <CourseTag courseId={jlptToCourseId(k.jlptLevel as JlptLevel)} compact />}
                </div>
              </Link>
            ))}
          </div>
        </JpSurface>
        );
      })()}

      {/* Tatoeba Example Sentences */}
      <JpSurface padding="md" className="mb-6">
        <h2
          className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
          style={{ color: "var(--jp-text-subtle)" }}
        >
          Example Sentences ({examples.length})
        </h2>
        {examples.length === 0 ? (
          <p className="text-xs" style={{ color: "var(--jp-text-subtle)" }}>
            No linked Tatoeba example sentences are attached to this entry.
          </p>
        ) : (
          <ul className="divide-y" style={{ borderColor: "var(--jp-border)" }}>
            {examples.map((ex) => (
              <li key={ex.id} className="py-3 first:pt-1 last:pb-1 space-y-1" style={{ borderColor: "var(--jp-border)" }}>
                <div className="text-base leading-relaxed" style={{ color: "var(--jp-text)" }}>
                  <RubyText text={ex.furiganaText || ex.japaneseText} />
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                  {ex.englishText}
                </p>
                {ex.tatoebaId && (
                  <a
                    href={`https://tatoeba.org/sentences/show/${ex.tatoebaId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block font-mono text-[10px] hover:underline"
                    style={{ color: "var(--jp-text-subtle)" }}
                  >
                    tatoeba.org/sentences/show/{ex.tatoebaId} ↗
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </JpSurface>

      {/* Attribution */}
      <p className="text-[11px] leading-relaxed" style={{ color: "var(--jp-text-subtle)" }}>
        Sources: JMdict 2025-03-29 (EDRDG, CC BY-SA 4.0) · OpenJLPT 0.3.0 (CC BY-SA 4.0) · Example
        sentences from Tatoeba (CC BY 2.0 FR).{" "}
        <Link href={jpHref("/sources")} className="underline hover:opacity-80">
          View sources &amp; licenses
        </Link>
        .
      </p>
    </div>
  );
}
