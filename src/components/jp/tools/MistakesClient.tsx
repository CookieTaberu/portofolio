"use client";

import React, { useMemo, useState } from "react";
import {
  CourseTag,
  IconAlertCircle,
  JpBadge,
  JpButton,
  JpEmptyState,
  JpSurface,
} from "@/components/jp/ui";
import { useJpPlatform } from "@/context/JpPlatformContext";
import {
  groupMistakes,
  MISTAKE_CATEGORY_LABELS,
  type MistakeCategory,
} from "@/lib/jp/engine";
import { ToolPageHeader } from "./ToolPageHeader";
import { formatRelativeDate } from "./tool-utils";

const CATEGORY_TO_PRACTICE_PARAM: Record<MistakeCategory, string> = {
  particle_confusion: "grammar",
  kana_confusion: "kana",
  kanji_reading: "kanji",
  conjugation_error: "conjugation",
  grammar_confusion: "grammar",
  vocab_recall: "vocab",
  other: "all",
};

export function MistakesClient() {
  const { jpHref, mistakes, resolveMistake, deleteMistake, hydrated } = useJpPlatform();
  const [filter, setFilter] = useState<"active" | "resolved" | "all">("active");

  const filteredMistakes = useMemo(() => {
    if (!hydrated) return [];
    if (filter === "active") return mistakes.filter((m) => !m.resolved);
    if (filter === "resolved") return mistakes.filter((m) => m.resolved);
    return mistakes;
  }, [hydrated, mistakes, filter]);

  const groups = useMemo(
    () => groupMistakes(filteredMistakes),
    [filteredMistakes]
  );

  const mistakeById = useMemo(() => {
    const map = new Map<string, (typeof mistakes)[number]>();
    for (const m of mistakes) map.set(m.id, m);
    return map;
  }, [mistakes]);

  const activeCount = hydrated ? mistakes.filter((m) => !m.resolved).length : 0;
  const resolvedCount = hydrated ? mistakes.filter((m) => m.resolved).length : 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <ToolPageHeader
        eyebrow="Targeted Remediation"
        japaneseLabel="誤答ノート"
        title="Mistake Notebook"
        description="Automatically groups recurring errors across kana, kanji readings, particles, conjugations, grammar, and vocabulary recall so you can drill your exact weak patterns."
        actions={
          <JpButton
            variant="primary"
            size="sm"
            href={jpHref("/practice?mode=weakness")}
          >
            Practice Weaknesses →
          </JpButton>
        }
      />

      {/* Filter Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Mistake filter">
          <JpButton
            size="sm"
            variant={filter === "active" ? "subtle" : "ghost"}
            ariaPressed={filter === "active"}
            onClick={() => setFilter("active")}
          >
            Active ({activeCount})
          </JpButton>
          <JpButton
            size="sm"
            variant={filter === "resolved" ? "subtle" : "ghost"}
            ariaPressed={filter === "resolved"}
            onClick={() => setFilter("resolved")}
          >
            Resolved ({resolvedCount})
          </JpButton>
          <JpButton
            size="sm"
            variant={filter === "all" ? "subtle" : "ghost"}
            ariaPressed={filter === "all"}
            onClick={() => setFilter("all")}
          >
            All ({activeCount + resolvedCount})
          </JpButton>
        </div>
      </div>

      {groups.length === 0 ? (
        <JpEmptyState
          glyph="記録"
          title={filter === "active" ? "No unresolved mistakes!" : "No mistakes recorded in this view"}
          description="Incorrect answers from the Conjugation Trainer, Custom Practice, and course exercises automatically appear here grouped by error pattern."
          action={
            <>
              <JpButton href={jpHref("/conjugation")} variant="primary" size="sm">
                Open Conjugation Trainer
              </JpButton>
              <JpButton href={jpHref("/practice")} variant="secondary" size="sm">
                Start Custom Practice
              </JpButton>
            </>
          }
        />
      ) : (
        <div className="space-y-5">
          {groups.map((group) => (
            <JpSurface key={group.category} padding="md" className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-3" style={{ borderColor: "var(--jp-border)" }}>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <IconAlertCircle className="h-4 w-4" />
                    <h2 className="text-base font-semibold" style={{ color: "var(--jp-text)" }}>
                      {MISTAKE_CATEGORY_LABELS[group.category]}
                    </h2>
                    <JpBadge tone="error" mono>
                      {group.count} item{group.count === 1 ? "" : "s"}
                    </JpBadge>
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                    {group.summary}
                  </p>
                </div>
                <JpButton
                  size="sm"
                  variant="subtle"
                  href={jpHref(`/practice?mode=weakness&category=${CATEGORY_TO_PRACTICE_PARAM[group.category]}`)}
                >
                  Drill {group.label.split(" ")[0]} →
                </JpButton>
              </div>

              {/* Top Confused Pairs */}
              {group.topConfusions.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-wider" style={{ color: "var(--jp-text-subtle)" }}>
                    Top confusions:
                  </span>
                  {group.topConfusions.slice(0, 4).map((pair, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 rounded-[5px] border px-2.5 py-1 text-xs"
                      style={{
                        backgroundColor: "var(--jp-surface-deep)",
                        borderColor: "var(--jp-border)",
                      }}
                    >
                      <span className="line-through" style={{ color: "var(--jp-error)" }} lang="ja">
                        {pair.userAnswer || "∅"}
                      </span>
                      <span style={{ color: "var(--jp-text-subtle)" }}>→</span>
                      <span className="font-semibold" style={{ color: "var(--jp-success)" }} lang="ja">
                        {pair.expectedAnswer}
                      </span>
                      <span className="font-mono text-[10px]" style={{ color: "var(--jp-text-subtle)" }}>
                        ×{pair.count}
                      </span>
                    </span>
                  ))}
                </div>
              )}

              {/* Individual Entries */}
              <ul className="divide-y" style={{ borderColor: "var(--jp-border)" }}>
                {group.items.map((item) => {
                  const full = mistakeById.get(item.id);
                  const isResolved = Boolean(full?.resolved);
                  return (
                    <li
                      key={item.id}
                      className="flex flex-col gap-2.5 py-3 first:pt-1 last:pb-1 sm:flex-row sm:items-start sm:justify-between"
                      style={{ borderColor: "var(--jp-border)" }}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {full?.courseId && <CourseTag courseId={full.courseId} compact />}
                          {item.exerciseType && (
                            <JpBadge tone="neutral" mono>
                              {item.exerciseType}
                            </JpBadge>
                          )}
                          {full && full.occurrenceCount > 1 && (
                            <JpBadge tone="warn" mono>
                              ×{full.occurrenceCount}
                            </JpBadge>
                          )}
                          <span className="font-mono text-[10px]" style={{ color: "var(--jp-text-subtle)" }}>
                            {formatRelativeDate(full?.lastSeenAt ?? item.timestamp)}
                          </span>
                        </div>
                        {item.prompt && (
                          <p className="text-xs font-medium" style={{ color: "var(--jp-text)" }}>
                            {item.prompt}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          <span style={{ color: "var(--jp-text-muted)" }}>
                            Yours:{" "}
                            <span className="font-semibold line-through" style={{ color: "var(--jp-error)" }} lang="ja">
                              {item.userAnswer || "(empty)"}
                            </span>
                          </span>
                          <span style={{ color: "var(--jp-text-muted)" }}>
                            Expected:{" "}
                            <span className="font-semibold" style={{ color: "var(--jp-success)" }} lang="ja">
                              {item.expectedAnswer}
                            </span>
                          </span>
                        </div>
                        {item.mismatchHint && (
                          <p className="text-[11px]" style={{ color: "var(--jp-warn)" }}>
                            Explanation: {item.mismatchHint}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <JpButton
                          size="sm"
                          variant={isResolved ? "secondary" : "subtle"}
                          onClick={() => resolveMistake(item.id, !isResolved)}
                        >
                          {isResolved ? "Reopen" : "Resolve"}
                        </JpButton>
                        <JpButton
                          size="sm"
                          variant="ghost"
                          onClick={() => deleteMistake(item.id)}
                        >
                          Delete
                        </JpButton>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </JpSurface>
          ))}
        </div>
      )}
    </div>
  );
}
