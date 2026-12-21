"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  COURSE_META,
  COURSE_ORDER,
  CourseTag,
  IconClock,
  JpBadge,
  JpButton,
  JpEmptyState,
  JpSurface,
} from "@/components/jp/ui";
import { useJpPlatform } from "@/context/JpPlatformContext";
import {
  previewIntervals,
  Rating,
  type FsrsCard,
  type FsrsRating,
} from "@/lib/jp/engine";
import { ToolPageHeader } from "./ToolPageHeader";
import type { CourseId } from "@/lib/jp/db/types";

interface StarterPrompt {
  id: string;
  targetId: string;
  targetType: "kana" | "kanji" | "vocab" | "grammar";
  courseId: CourseId;
  jlptLevel: "N5" | "N4" | null;
  direction: string;
  prompt: string;
  subPrompt: string;
  answer: string;
  detail: string;
}

const STARTER_CARDS: readonly StarterPrompt[] = [
  {
    id: "kana:あ:recognition",
    targetId: "あ",
    targetType: "kana",
    courseId: "foundations",
    jlptLevel: null,
    direction: "Kana Recognition",
    prompt: "あ",
    subPrompt: "What is the Hepburn romaji for this Hiragana?",
    answer: "a",
    detail: "First vowel in the gojūon table (あいうえお).",
  },
  {
    id: "kanji:日:meaning",
    targetId: "日",
    targetType: "kanji",
    courseId: "n5",
    jlptLevel: "N5",
    direction: "Kanji Meaning",
    prompt: "日",
    subPrompt: "Recall primary meaning & main readings",
    answer: "day / sun",
    detail: "On: ニチ・ジツ · Kun: ひ・-び・-か",
  },
  {
    id: "kanji:食:meaning",
    targetId: "食",
    targetType: "kanji",
    courseId: "n5",
    jlptLevel: "N5",
    direction: "Kanji Meaning",
    prompt: "食",
    subPrompt: "Recall primary meaning & main readings",
    answer: "eat / food",
    detail: "On: ショク・ジキ · Kun: た.べる・く.う",
  },
  {
    id: "vocab:図書館:reading",
    targetId: "図書館",
    targetType: "vocab",
    courseId: "n5",
    jlptLevel: "N5",
    direction: "Vocab Reading",
    prompt: "図書館",
    subPrompt: "Recall kana reading and English meaning",
    answer: "としょかん — library",
    detail: "Compound noun: 図 (diagram) + 書 (writing) + 館 (building).",
  },
  {
    id: "vocab:食べる:meaning",
    targetId: "食べる",
    targetType: "vocab",
    courseId: "n5",
    jlptLevel: "N5",
    direction: "Vocab Reading",
    prompt: "食べる",
    subPrompt: "Recall reading, verb class, and meaning",
    answer: "たべる — to eat (ichidan)",
    detail: "Te-form: 食べて · Negative: 食べない",
  },
  {
    id: "grammar:ながら:formation",
    targetId: "ながら",
    targetType: "grammar",
    courseId: "n4",
    jlptLevel: "N4",
    direction: "Grammar Formation",
    prompt: "〜ながら",
    subPrompt: "How does it attach, and what does it express?",
    answer: "V-ます stem + ながら — while doing",
    detail: "Marks two simultaneous actions by the same subject (e.g. 音楽を聞きながら勉強する).",
  },
];

const STARTER_LOOKUP = new Map<string, StarterPrompt>(STARTER_CARDS.map((c) => [c.id, c]));

const RATING_CONFIG: ReadonlyArray<{
  rating: FsrsRating;
  label: string;
  colorVar: string;
  bgVar: string;
  shortcut: string;
}> = [
  { rating: Rating.Again, label: "Again", colorVar: "var(--jp-error)", bgVar: "var(--jp-error-soft)", shortcut: "1" },
  { rating: Rating.Hard, label: "Hard", colorVar: "var(--jp-warn)", bgVar: "var(--jp-warn-soft)", shortcut: "2" },
  { rating: Rating.Good, label: "Good", colorVar: "var(--jp-blue-hi)", bgVar: "var(--jp-blue-soft)", shortcut: "3" },
  { rating: Rating.Easy, label: "Easy", colorVar: "var(--jp-success)", bgVar: "var(--jp-success-soft)", shortcut: "4" },
];

export function ReviewClient() {
  const {
    jpHref,
    getDueQueue,
    getDueCount,
    submitFsrsReview,
    ensureReviewCard,
    reviewCards,
    bookmarks,
    hydrated,
  } = useJpPlatform();

  const [scope, setScope] = useState<"global" | CourseId>("global");
  const [revealed, setRevealed] = useState(false);
  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [ratingCounts, setRatingCounts] = useState<Record<FsrsRating, number>>({
    1: 0,
    2: 0,
    3: 0,
    4: 0,
  });

  const dueQueue: FsrsCard[] = useMemo(() => {
    if (!hydrated) return [];
    return getDueQueue(scope === "global" ? undefined : scope, { includeNew: true });
  }, [hydrated, getDueQueue, scope, reviewCards]);

  const currentCard = dueQueue[0] ?? null;

  const intervals = useMemo(() => {
    if (!currentCard) return null;
    return previewIntervals(currentCard, new Date());
  }, [currentCard]);

  // Resolve display info from starter lookup, bookmark, or card metadata
  const displayInfo = useMemo(() => {
    if (!currentCard) return null;
    const starter = STARTER_LOOKUP.get(currentCard.id);
    if (starter) {
      return {
        prompt: starter.prompt,
        subPrompt: starter.subPrompt,
        answer: starter.answer,
        detail: starter.detail,
        direction: currentCard.direction ?? starter.direction,
      };
    }
    const bookmark = bookmarks.find(
      (b) => b.entityId === currentCard.targetId && b.entityType === currentCard.targetType
    );
    return {
      prompt: bookmark?.label ?? currentCard.targetId ?? currentCard.id,
      subPrompt: `Recall ${currentCard.direction ?? "reading & meaning"}`,
      answer: bookmark
        ? [bookmark.reading, bookmark.gloss].filter(Boolean).join(" — ") || bookmark.label
        : "Check full dictionary sheet to verify details.",
      detail: currentCard.targetType
        ? `Type: ${currentCard.targetType} · Stability: ${currentCard.stability.toFixed(1)}d · Reps: ${currentCard.reps}`
        : `Stability: ${currentCard.stability.toFixed(1)}d · Reps: ${currentCard.reps}`,
      direction: currentCard.direction ?? `${currentCard.targetType ?? "Item"} Recall`,
    };
  }, [currentCard, bookmarks]);

  const handleRate = (rating: FsrsRating) => {
    if (!currentCard) return;
    submitFsrsReview(currentCard.id, rating, {
      targetId: currentCard.targetId,
      targetType: currentCard.targetType,
      courseId: currentCard.courseId,
      jlptLevel: currentCard.jlptLevel,
      direction: currentCard.direction,
    });
    setSessionReviewed((n) => n + 1);
    setRatingCounts((prev) => ({ ...prev, [rating]: prev[rating] + 1 }));
    setRevealed(false);
  };

  const seedStarterQueue = () => {
    for (const s of STARTER_CARDS) {
      ensureReviewCard(s.id, {
        targetId: s.targetId,
        targetType: s.targetType,
        courseId: s.courseId,
        jlptLevel: s.jlptLevel,
        direction: s.direction,
      });
    }
  };

  const globalDue = hydrated ? getDueCount() : 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      <ToolPageHeader
        eyebrow="Spaced Repetition"
        japaneseLabel="復習"
        title="FSRS Review Queue"
        description="Global cross-course spaced repetition powered by the FSRS-5 scheduler. Switching course filters never drops overdue cards from earlier levels."
        actions={
          <div className="flex items-center gap-2 font-mono text-xs" style={{ color: "var(--jp-text-muted)" }}>
            <IconClock className="h-4 w-4" />
            <span>{dueQueue.length} due</span>
            {sessionReviewed > 0 && (
              <JpBadge tone="success" mono>
                {sessionReviewed} reviewed
              </JpBadge>
            )}
          </div>
        }
      />

      {/* Course Scope Filter */}
      <div className="mb-6 flex flex-wrap items-center gap-1.5" role="group" aria-label="Review queue scope">
        <JpButton
          size="sm"
          variant={scope === "global" ? "primary" : "secondary"}
          ariaPressed={scope === "global"}
          onClick={() => {
            setScope("global");
            setRevealed(false);
          }}
        >
          Global (All Courses) · {globalDue}
        </JpButton>
        {COURSE_ORDER.map((cid) => {
          const count = hydrated ? getDueCount(cid) : 0;
          const active = scope === cid;
          return (
            <JpButton
              key={cid}
              size="sm"
              variant={active ? "subtle" : "ghost"}
              ariaPressed={active}
              onClick={() => {
                setScope(cid);
                setRevealed(false);
              }}
            >
              {COURSE_META[cid].shortLabel === "00" ? "Foundations" : COURSE_META[cid].shortLabel}
              {count > 0 ? ` (${count})` : ""}
            </JpButton>
          );
        })}
      </div>

      {/* Empty Queue State */}
      {!currentCard && (
        <JpSurface padding="lg" className="space-y-5 text-center">
          <JpEmptyState
            glyph="完了"
            title={
              sessionReviewed > 0
                ? "Review session complete!"
                : "No FSRS cards are due right now"
            }
            description={
              sessionReviewed > 0
                ? `You completed ${sessionReviewed} review${sessionReviewed === 1 ? "" : "s"} this session (${ratingCounts[1]} Again · ${ratingCounts[2]} Hard · ${ratingCounts[3]} Good · ${ratingCounts[4]} Easy).`
                : "Add kanji, vocabulary, or grammar cards from the Dictionary or lessons, or load 6 starter Foundations/N5 cards to try FSRS scheduling immediately."
            }
            action={
              <>
                <JpButton variant="primary" size="sm" onClick={seedStarterQueue}>
                  Seed 6 Starter Cards
                </JpButton>
                <JpButton variant="secondary" size="sm" href={jpHref("/dictionary")}>
                  Browse Dictionary
                </JpButton>
              </>
            }
          />
        </JpSurface>
      )}

      {/* Active Review Card */}
      {currentCard && displayInfo && (
        <JpSurface padding="lg" className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {currentCard.courseId && <CourseTag courseId={currentCard.courseId} compact />}
              <JpBadge tone="pink">{displayInfo.direction}</JpBadge>
              <JpBadge tone="neutral" mono>
                {currentCard.state}
              </JpBadge>
            </div>
            <div className="font-mono text-[11px]" style={{ color: "var(--jp-text-subtle)" }}>
              Remaining: {dueQueue.length} · Reps: {currentCard.reps} · Lapses: {currentCard.lapses}
            </div>
          </div>

          <div
            className="flex min-h-[210px] flex-col items-center justify-center rounded-[8px] border px-6 py-10 text-center"
            style={{
              backgroundColor: "var(--jp-surface-deep)",
              borderColor: "var(--jp-border)",
            }}
          >
            <div
              className="jp-font-mincho text-5xl font-semibold tracking-wide sm:text-6xl"
              style={{ color: "var(--jp-text)" }}
              lang="ja"
            >
              {displayInfo.prompt}
            </div>
            <p className="mt-3 text-sm" style={{ color: "var(--jp-text-muted)" }}>
              {displayInfo.subPrompt}
            </p>

            {revealed && (
              <div
                className="mt-6 w-full max-w-md border-t pt-5 space-y-2"
                style={{ borderColor: "var(--jp-border)" }}
              >
                <div className="text-xl font-semibold" style={{ color: "var(--jp-blue-hi)" }}>
                  {displayInfo.answer}
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                  {displayInfo.detail}
                </p>
                {currentCard.targetType === "kanji" && currentCard.targetId && (
                  <Link
                    href={jpHref(`/dictionary/kanji/${encodeURIComponent(currentCard.targetId)}`)}
                    className="inline-block text-[11px] hover:underline"
                    style={{ color: "var(--jp-blue-hi)" }}
                  >
                    Open kanji sheet →
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Action Bar: Reveal or 4 FSRS Rating Buttons with live previewIntervals() */}
          {!revealed ? (
            <div className="flex justify-center">
              <JpButton variant="primary" size="lg" onClick={() => setRevealed(true)}>
                Reveal Answer
              </JpButton>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="text-center font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                Rate your recall — live FSRS-5 next interval preview
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {RATING_CONFIG.map((cfg) => {
                  const preview = intervals?.[cfg.rating];
                  return (
                    <button
                      key={cfg.rating}
                      type="button"
                      onClick={() => handleRate(cfg.rating)}
                      className="flex min-h-[60px] flex-col items-center justify-center rounded-[8px] border px-3 py-2.5 transition-colors hover:brightness-110 cursor-pointer"
                      style={{
                        backgroundColor: cfg.bgVar,
                        borderColor: `color-mix(in srgb, ${cfg.colorVar} 38%, transparent)`,
                        color: cfg.colorVar,
                      }}
                    >
                      <span className="text-sm font-semibold">{cfg.label}</span>
                      <span className="mt-0.5 font-mono text-xs opacity-90">
                        {preview?.intervalLabel ?? "—"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </JpSurface>
      )}
    </div>
  );
}
