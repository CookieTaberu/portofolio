"use client";

import React, { useEffect, useState } from "react";
import { useJpPlatform } from "@/context/JpPlatformContext";
import { JourneyCompass, type JourneyCourseStats } from "@/components/jp/shell";
import {
  CompassMark,
  COURSE_META,
  COURSE_ORDER,
  IconArrowLeft,
  IconBook,
  IconCheckSquare,
  IconKanji,
  IconRepeat,
  IconScan,
  IconSearch,
  JpBadge,
  JpButton,
  JpSurface,
} from "@/components/jp/ui";
import type { CourseId } from "@/lib/jp/db/types";

interface CourseApiSummary {
  id: CourseId;
  title?: string;
  subtitle?: string;
  unitCount?: number;
  lessonCount?: number;
  kanjiCount?: number;
  vocabCount?: number;
  grammarCount?: number;
  readingCount?: number;
}

const FALLBACK_COUNTS: Record<CourseId, { label: string; kanji: number; vocab: number; grammar: number; caption: string }> = {
  foundations: { label: "Foundations", kanji: 50, vocab: 230, grammar: 0, caption: "230 kana · 50 radicals" },
  n5: { label: "JLPT N5", kanji: 84, vocab: 674, grammar: 81, caption: "84 kanji · 674 words · 81 grammar" },
  n4: { label: "JLPT N4", kanji: 169, vocab: 630, grammar: 98, caption: "169 kanji · 630 words · 98 grammar" },
  n3: { label: "JLPT N3", kanji: 387, vocab: 1659, grammar: 101, caption: "387 kanji · 1,659 words · 101 grammar" },
  n2: { label: "JLPT N2", kanji: 398, vocab: 1778, grammar: 123, caption: "398 kanji · 1,778 words · 123 grammar" },
  n1: { label: "JLPT N1", kanji: 1345, vocab: 3070, grammar: 123, caption: "1,345 kanji · 3,070 words · 123 grammar" },
};

const DATASET_HIGHLIGHTS = [
  { label: "JMdict Entries", value: "211,308", note: "Full dictionary indexed server-side (EDRDG)" },
  { label: "KANJIDIC2 Kanji", value: "13,108", note: "2,383 mapped to OpenJLPT N5–N1" },
  { label: "Grammar Patterns", value: "526", note: "Formations, nuances & example sentences" },
  { label: "KanjiVG Stroke SVGs", value: "6,984", note: "Verified stroke order for kanji & kana" },
];

const STUDY_PILLARS = [
  {
    icon: IconKanji,
    title: "Foundations First",
    body: "Complete Hiragana, Katakana (including 19 foreign loanword pairs), confusable-character drills, and 50 core radicals with animated KanjiVG strokes.",
    href: "/foundations",
    cta: "Open Foundations",
  },
  {
    icon: IconRepeat,
    title: "FSRS Spaced Repetition",
    body: "Multi-direction recall cards scheduled with FSRS stability and retrievability. Reviews carry across levels so switching courses never hides earlier debt.",
    href: "/review",
    cta: "Review Queue",
  },
  {
    icon: IconSearch,
    title: "Full Dictionary & De-inflection",
    body: "Instant server-side search across 211,308 words, 13,108 kanji, and 526 grammar points — with automatic verb/adjective de-inflection chains.",
    href: "/dictionary",
    cta: "Search Dictionary",
  },
  {
    icon: IconScan,
    title: "Japanese Text Analyzer",
    body: "Paste any Japanese passage to inspect tokenized words, lemmas, JLPT level estimates, and coverage against your personal mastered items.",
    href: "/analyzer",
    cta: "Analyze Text",
  },
  {
    icon: IconBook,
    title: "Structured Courses (N5 → N1)",
    body: "Bite-sized units connecting kanji, vocabulary, grammar contrasts, and original reading passages — never a flat list of isolated words.",
    href: "/learn/n5",
    cta: "Explore JLPT N5",
  },
  {
    icon: IconCheckSquare,
    title: "Honest Text-Section Mocks",
    body: "Timed written-section practice aligned to official JLPT reading durations (60 / 80 / 100 / 105 / 110 min), explicitly noting listening is excluded.",
    href: "/practice?mode=placement",
    cta: "Placement Check",
  },
];

export function LandingClient() {
  const { jpHref, masteryMap, getDueCount } = useJpPlatform();
  const [liveCourses, setLiveCourses] = useState<CourseApiSummary[] | null>(null);
  const [liveLoaded, setLiveLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/jp/courses", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as { courses?: CourseApiSummary[] } | CourseApiSummary[];
      })
      .then((json) => {
        if (cancelled || !json) return;
        const list = Array.isArray(json) ? json : json.courses;
        if (Array.isArray(list) && list.length > 0) {
          setLiveCourses(list);
          setLiveLoaded(true);
        }
      })
      .catch(() => {
        // Silently retain verified baseline fallback labels.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const statsByCourse: Partial<Record<CourseId, JourneyCourseStats>> = {};
  for (const courseId of COURSE_ORDER) {
    const live = liveCourses?.find((c) => c.id === courseId);
    const fallback = FALLBACK_COUNTS[courseId];
    let caption = fallback.caption;
    if (live) {
      if (courseId === "foundations") {
        caption = live.lessonCount ? `${live.unitCount ?? 6} units · ${live.lessonCount} lessons` : fallback.caption;
      } else if (
        typeof live.kanjiCount === "number" &&
        typeof live.vocabCount === "number"
      ) {
        caption = `${live.kanjiCount.toLocaleString()} kanji · ${live.vocabCount.toLocaleString()} words`;
      }
    }
    const masteredCount = Object.entries(masteryMap).filter(
      ([id, rec]) => rec.state === "mastered" && id.toLowerCase().includes(courseId)
    ).length;
    statsByCourse[courseId] = {
      caption,
      dueCount: getDueCount(courseId),
      masteredPct: masteredCount > 0 ? Math.min(100, masteredCount) : 0,
    };
  }

  return (
    <div className="space-y-14 pb-10">
      {/* Editorial Hero */}
      <section className="relative pt-4 sm:pt-8">
        <div className="max-w-3xl space-y-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border"
              style={{
                borderColor: "var(--jp-border-strong)",
                backgroundColor: "var(--jp-blue-soft)",
                color: "var(--jp-blue-hi)",
              }}
              aria-hidden="true"
            >
              <CompassMark className="h-4 w-4" />
            </span>
            <JpBadge tone="blue" mono>道標 · Michishirube</JpBadge>
            <JpBadge tone="neutral">Text-Focused Japanese Platform</JpBadge>
          </div>

          <div className="space-y-3">
            <h1
              className="jp-font-mincho text-3xl sm:text-5xl font-medium leading-[1.45] tracking-[0.02em]"
              style={{ color: "var(--jp-text)" }}
              lang="ja"
            >
              迷いながらでも、一歩ずつ。
            </h1>
            <p
              className="text-sm font-medium tracking-wide"
              style={{ color: "var(--jp-blue-hi)" }}
            >
              少しずつ、前へ。 — Even while unsure, one quiet step forward.
            </p>
          </div>

          <p
            className="max-w-2xl text-base leading-relaxed"
            style={{ color: "var(--jp-text-muted)" }}
          >
            A calm, editorial Japanese learning and{" "}
            <span style={{ color: "var(--jp-text)" }}>partial JLPT preparation</span>{" "}
            notebook guiding you from first kana and radicals all the way through N1 —
            built on structured reading, KanjiVG stroke order, real dictionary data, and
            honest FSRS retention tracking.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <JpButton href={jpHref("/foundations")} variant="primary" size="lg">
              Start at Foundations →
            </JpButton>
            <JpButton href={jpHref("/dashboard")} variant="secondary" size="lg">
              Open Dashboard
            </JpButton>
            <JpButton href={jpHref("/practice?mode=placement")} variant="ghost" size="lg">
              Take Placement Assessment
            </JpButton>
          </div>
        </div>

        {/* Hairline compass line journey */}
        <JpSurface as="div" padding="md" className="mt-10">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em]" style={{ color: "var(--jp-text-subtle)" }}>
                01 · Learning Compass
              </span>
              <span className="text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
                — Jump anywhere freely; prerequisites guide, never lock.
              </span>
            </div>
            {liveLoaded && (
              <JpBadge tone="success" mono>Live Catalog</JpBadge>
            )}
          </div>
          <JourneyCompass statsByCourse={statsByCourse} />
        </JpSurface>
      </section>

      {/* Honest Dataset Strip */}
      <section aria-labelledby="dataset-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="dataset-heading"
            className="font-mono text-[11px] uppercase tracking-[0.08em]"
            style={{ color: "var(--jp-text-subtle)" }}
          >
            02 · Grounded Dataset Coverage
          </h2>
          <JpButton href={jpHref("/sources")} variant="ghost" size="sm">
            Inspect Sources &amp; Licenses →
          </JpButton>
        </div>

        <div
          className="grid grid-cols-2 gap-px overflow-hidden rounded-[8px] border md:grid-cols-4"
          style={{
            borderColor: "var(--jp-border)",
            backgroundColor: "var(--jp-border)",
          }}
        >
          {DATASET_HIGHLIGHTS.map((stat) => (
            <div
              key={stat.label}
              className="p-4 sm:p-5"
              style={{ backgroundColor: "var(--jp-surface)" }}
            >
              <div
                className="font-mono text-2xl sm:text-3xl font-medium tabular-nums"
                style={{ color: "var(--jp-text)" }}
              >
                {stat.value}
              </div>
              <div className="mt-1 text-xs font-medium" style={{ color: "var(--jp-blue-hi)" }}>
                {stat.label}
              </div>
              <div className="mt-1 text-[11px] leading-snug" style={{ color: "var(--jp-text-subtle)" }}>
                {stat.note}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Study Architecture Pillars */}
      <section aria-labelledby="pillars-heading" className="space-y-5">
        <div className="space-y-1">
          <h2
            id="pillars-heading"
            className="font-mono text-[11px] uppercase tracking-[0.08em]"
            style={{ color: "var(--jp-text-subtle)" }}
          >
            03 · Built for Long-Term Text Comprehension
          </h2>
          <p className="text-lg font-medium" style={{ color: "var(--jp-text)" }}>
            Quiet tools designed to work together
          </p>
        </div>

        <div className="grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2 lg:grid-cols-3">
          {STUDY_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article
                key={pillar.title}
                className="flex flex-col border-t pt-4"
                style={{ borderColor: "var(--jp-border)" }}
              >
                <div className="flex items-center gap-2.5">
                  <span style={{ color: "var(--jp-blue-hi)" }}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <h3 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                    {pillar.title}
                  </h3>
                </div>
                <p
                  className="mt-2 flex-1 text-xs leading-relaxed"
                  style={{ color: "var(--jp-text-muted)" }}
                >
                  {pillar.body}
                </p>
                <div className="mt-3">
                  <JpButton href={jpHref(pillar.href)} variant="ghost" size="sm" className="!px-0">
                    {pillar.cta} →
                  </JpButton>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Transparent Scope Note */}
      <section aria-labelledby="scope-heading">
        <JpSurface tone="notebook" padding="lg">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-4 space-y-2">
              <JpBadge tone="warn" mono>Transparent Scope</JpBadge>
              <h2
                id="scope-heading"
                className="text-base font-semibold"
                style={{ color: "var(--jp-text)" }}
              >
                Text-Focused Platform — Listening Intentionally Excluded
              </h2>
              <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                道標 Michishirube concentrates strictly on written Japanese proficiency and
                partial JLPT text-section preparation.
              </p>
            </div>
            <div className="lg:col-span-8 grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
              <div className="space-y-1.5">
                <p className="font-semibold" style={{ color: "var(--jp-success)" }}>
                  Included
                </p>
                <ul className="space-y-1 leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                  <li>• Hiragana, Katakana, extended loanword kana &amp; 50 core radicals</li>
                  <li>• Kanji meanings, readings, components &amp; KanjiVG stroke order</li>
                  <li>• Vocabulary, JMdict senses, de-inflection &amp; 16-form conjugations</li>
                  <li>• Grammar patterns, contrasts &amp; original reading passages</li>
                  <li>• FSRS spaced repetition, Mistake Notebook &amp; text-section timed mocks</li>
                </ul>
              </div>
              <div className="space-y-1.5">
                <p className="font-semibold" style={{ color: "var(--jp-text)" }}>
                  Intentionally Out of Scope
                </p>
                <ul className="space-y-1 leading-relaxed" style={{ color: "var(--jp-text-subtle)" }}>
                  <li>• No JLPT listening (聴解) sections or audio playback</li>
                  <li>• No pronunciation audio, TTS, STT, or speaking assessments</li>
                  <li>• No claim of official JLPT scaled scores or pass/fail guarantees</li>
                  <li>• Current JMdict build contains English glosses only (schema ready for future Indonesian glosses)</li>
                </ul>
              </div>
            </div>
          </div>
        </JpSurface>
      </section>

      {/* Course Index Quick Row */}
      <section className="space-y-4">
        <h2
          className="font-mono text-[11px] uppercase tracking-[0.08em]"
          style={{ color: "var(--jp-text-subtle)" }}
        >
          04 · Six Stages, One Continuous Notebook
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {COURSE_ORDER.map((cid) => {
            const meta = COURSE_META[cid];
            const fb = FALLBACK_COUNTS[cid];
            return (
              <JpButton
                key={cid}
                href={jpHref(meta.href)}
                variant="secondary"
                className="!h-auto !flex-col !items-start !justify-start !gap-1 !p-3.5 text-left"
              >
                <span className="font-mono text-[11px] font-semibold" style={{ color: meta.cssVar }}>
                  {meta.shortLabel} · <span className="font-sans" lang="ja">{meta.japaneseLabel}</span>
                </span>
                <span className="text-xs font-medium" style={{ color: "var(--jp-text)" }}>
                  {meta.label}
                </span>
                <span className="text-[11px] font-normal" style={{ color: "var(--jp-text-subtle)" }}>
                  {fb.caption.split("·")[0].trim()}
                </span>
              </JpButton>
            );
          })}
        </div>
      </section>

      {/* Minimal Footer Note */}
      <footer
        className="flex flex-col gap-2 border-t pt-6 text-[11px] sm:flex-row sm:items-center sm:justify-between"
        style={{ borderColor: "var(--jp-border)", color: "var(--jp-text-subtle)" }}
      >
        <p>
          道標 Michishirube — Built with OpenJLPT (CC BY-SA 4.0), JMdict &amp; KANJIDIC2 (EDRDG, CC BY-SA 4.0), KanjiVG (CC BY-SA 3.0), and Tatoeba (CC BY 2.0 FR).
        </p>
        <a
          href="/home"
          className="inline-flex items-center gap-1 whitespace-nowrap transition-colors hover:text-[var(--jp-text)]"
        >
          <IconArrowLeft className="h-3 w-3" />
          Portfolio
        </a>
      </footer>
    </div>
  );
}
