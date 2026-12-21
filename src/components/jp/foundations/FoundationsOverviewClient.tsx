"use client";

import React from "react";
import { FOUNDATIONS_UNITS } from "../../../../data/curriculum/foundations";
import { useJpPlatform } from "@/context/JpPlatformContext";
import { CourseTag, JpBadge, JpButton, JpSurface } from "@/components/jp/ui";

const UNIT_DESTINATIONS: Record<number, string> = {
  1: "/foundations/hiragana",
  2: "/foundations/hiragana",
  3: "/foundations/katakana",
  4: "/foundations/katakana",
  5: "/foundations/components",
  6: "/foundations/assessment",
};

const QUICK_MODULES = [
  {
    title: "Hiragana Chart",
    ja: "ひらがな",
    meta: "46 basic · 20 dakuten · 5 handakuten · 33 yōon · っ",
    href: "/foundations/hiragana",
  },
  {
    title: "Katakana Chart",
    ja: "カタカナ",
    meta: "Complete syllabary + 19 extended foreign combinations",
    href: "/foundations/katakana",
  },
  {
    title: "50 Core Radicals",
    ja: "部首",
    meta: "Semantic components, positions & stroke principles",
    href: "/foundations/components",
  },
  {
    title: "Foundations Practice",
    ja: "練習",
    meta: "Randomized drills & 10 confusable-character pairs",
    href: "/foundations/practice",
  },
  {
    title: "Exit Assessment",
    ja: "確認テスト",
    meta: "24-item written readiness check before JLPT N5",
    href: "/foundations/assessment",
  },
];

export function FoundationsOverviewClient() {
  const { jpHref, isLessonCompleted } = useJpPlatform();

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <CourseTag courseId="foundations" showJapanese />
          <JpBadge tone="neutral" mono>6 Units · 230 Kana · 50 Radicals</JpBadge>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight" style={{ color: "var(--jp-text)" }}>
          Foundations — Finding Your First Direction
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
          Build steady reading and typing fluency in Hiragana, Katakana, extended loanword pairs,
          mora timing rules, and 50 core kanji radicals. Every character links directly to verified
          KanjiVG stroke order — text-focused, zero audio clutter.
        </p>
        <p className="jp-font-mincho text-xs" style={{ color: "var(--jp-text-subtle)" }} lang="ja">
          最初の一歩は、静かに確実に。
        </p>
      </section>

      {/* Quick Module Launchers */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {QUICK_MODULES.map((mod) => (
          <JpButton
            key={mod.href}
            href={jpHref(mod.href)}
            variant="secondary"
            className="!h-auto !flex-col !items-start !justify-start !gap-1.5 !p-4 text-left"
          >
            <span className="jp-font-mincho text-sm" style={{ color: "var(--jp-blue-hi)" }} lang="ja">
              {mod.ja}
            </span>
            <span className="text-xs font-semibold" style={{ color: "var(--jp-text)" }}>
              {mod.title}
            </span>
            <span className="text-[11px] font-normal leading-snug" style={{ color: "var(--jp-text-subtle)" }}>
              {mod.meta}
            </span>
          </JpButton>
        ))}
      </section>

      {/* 6 Thematic Units */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-mono text-[11px] uppercase tracking-[0.08em]" style={{ color: "var(--jp-text-subtle)" }}>
            Curriculum Roadmap — 6 Thematic Units
          </h2>
          <JpButton href={jpHref("/learn/n5")} variant="ghost" size="sm">
            Already know kana? Jump to N5 →
          </JpButton>
        </div>

        <div className="space-y-3">
          {FOUNDATIONS_UNITS.map((unit) => {
            const doneCount = unit.lessons.filter((l) => isLessonCompleted(l.id)).length;
            const dest = UNIT_DESTINATIONS[unit.unitNumber] ?? "/foundations/hiragana";
            return (
              <JpSurface key={unit.id} padding="md" className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold" style={{ color: "var(--jp-course-foundations)" }}>
                        UNIT {String(unit.unitNumber).padStart(2, "0")}
                      </span>
                      <span className="jp-font-jp text-xs" style={{ color: "var(--jp-text-subtle)" }} lang="ja">
                        {unit.titleJa}
                      </span>
                      <JpBadge tone="neutral" mono>{unit.estimatedMinutes} min</JpBadge>
                      {doneCount > 0 && (
                        <JpBadge tone="success" mono>
                          {doneCount}/{unit.lessons.length} done
                        </JpBadge>
                      )}
                    </div>
                    <h3 className="text-base font-semibold" style={{ color: "var(--jp-text)" }}>
                      {unit.title}
                    </h3>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                      {unit.description}
                    </p>
                  </div>

                  <JpButton href={jpHref(dest)} variant="subtle" size="sm" className="shrink-0">
                    Open Unit →
                  </JpButton>
                </div>

                {/* Lessons list */}
                <ul className="grid grid-cols-1 gap-2 border-t pt-3 md:grid-cols-2" style={{ borderColor: "var(--jp-border)" }}>
                  {unit.lessons.map((lesson) => {
                    const completed = isLessonCompleted(lesson.id);
                    return (
                      <li
                        key={lesson.id}
                        className="flex items-start justify-between gap-2 rounded-[6px] px-2.5 py-2 text-xs"
                        style={{ backgroundColor: "var(--jp-surface-deep)" }}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className="font-mono text-[10px]"
                              style={{ color: completed ? "var(--jp-success)" : "var(--jp-text-subtle)" }}
                            >
                              {unit.unitNumber}.{lesson.lessonNumber}
                            </span>
                            <span className="font-medium truncate" style={{ color: "var(--jp-text)" }}>
                              {lesson.title}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] line-clamp-1" style={{ color: "var(--jp-text-subtle)" }}>
                            {lesson.summary}
                          </p>
                        </div>
                        <span className="font-mono text-[10px] shrink-0" style={{ color: "var(--jp-text-subtle)" }}>
                          {lesson.estimatedMinutes}m
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </JpSurface>
            );
          })}
        </div>
      </section>
    </div>
  );
}
