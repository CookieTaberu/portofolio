"use client";

import React from "react";
import { Button, SpecTag } from "@/components/jp/ui";
import { useStudySettings } from "@/context/StudySettingsContext";
import type { ActiveJlptLevel, LevelMeta } from "@/data/jlpt/types";

export interface SeparatedProgressPanelProps {
  n5Total: number;
  n4Total: number;
}

export function SeparatedProgressPanel({
  n5Total,
  n4Total,
}: SeparatedProgressPanelProps) {
  const { getMasteredCount } = useStudySettings();
  const n5Done = getMasteredCount("n5");
  const n4Done = getMasteredCount("n4");
  const n5Pct = n5Total > 0 ? Math.min(100, Math.round((n5Done / n5Total) * 100)) : 0;
  const n4Pct = n4Total > 0 ? Math.min(100, Math.round((n4Done / n4Total) * 100)) : 0;

  return (
    <div className="space-y-4">
      <div className="rounded-[4px] border border-line bg-card p-5 space-y-5">
        <div className="flex items-center justify-between gap-2 border-b border-line/70 pb-3">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ink">
            Separated Stage Progress
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
            Local Storage
          </span>
        </div>

        {/* Independent N5 bar */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-center gap-2">
              <SpecTag tone="mygo">N5</SpecTag>
              <span className="text-sm font-medium text-ink">First Live</span>
            </div>
            <span className="font-mono text-xs text-muted">
              <strong className="text-ink">{n5Done}</strong> / {n5Total} ({n5Pct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-[2px] bg-surface border border-line/70">
            <div
              className="h-full bg-mygo transition-all duration-300"
              style={{ width: `${n5Pct}%` }}
            />
          </div>
        </div>

        {/* Independent N4 bar */}
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-center gap-2">
              <SpecTag tone="rose">N4</SpecTag>
              <span className="text-sm font-medium text-ink">Second Live</span>
            </div>
            <span className="font-mono text-xs text-muted">
              <strong className="text-ink">{n4Done}</strong> / {n4Total} ({n4Pct}%)
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-[2px] bg-surface border border-line/70">
            <div
              className="h-full bg-rose transition-all duration-300"
              style={{ width: `${n4Pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Tomori notebook philosophy card */}
      <div className="notebook-lines rounded-[4px] border border-line bg-card p-5 space-y-2">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-mygo">
          Why Separated Stages?
        </p>
        <p className="text-sm leading-relaxed text-ink">
          Every JLPT tier runs its own route and mastery log — <span className="font-mono">N5</span>{" "}
          never bleeds into <span className="font-mono">N4</span>. No listening clutter:
          pure Kanji traps, Vocab pairs, Grammar contrasts, Reading passages, and Star-Order drills.
        </p>
      </div>
    </div>
  );
}

export interface SetlistGridProps {
  metas: LevelMeta[];
  totals: Record<ActiveJlptLevel, number>;
}

export function SetlistGrid({ metas, totals }: SetlistGridProps) {
  const { getMasteredCount } = useStudySettings();

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {metas.map((meta) => {
        const isActive = meta.status === "active";
        const activeLevel = isActive ? (meta.level as ActiveJlptLevel) : null;
        const total = activeLevel ? totals[activeLevel] : 0;
        const done = activeLevel ? getMasteredCount(activeLevel) : 0;
        const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;

        return (
          <article
            key={meta.level}
            className={`flex h-full min-w-0 flex-col justify-between gap-5 rounded-[4px] border p-5 sm:p-6 transition-colors ${
              isActive
                ? "border-line bg-card hover:border-mygo/60"
                : "border-dashed border-line bg-surface/40"
            }`}
          >
            <div className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <SpecTag tone={isActive ? meta.accent : "default"}>
                  JLPT {meta.code}
                </SpecTag>
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
                  {isActive ? "Active Stage" : "Coming Soon"}
                </span>
              </div>

              <div className="space-y-1">
                <h3 className="font-serif text-2xl font-medium tracking-[-0.02em] text-ink">
                  {meta.stageTitle}
                </h3>
                <p className="font-jp text-xs text-muted" lang="ja">
                  {meta.jpTitle}
                </p>
              </div>

              <p className="text-sm leading-relaxed text-muted">{meta.tagline}</p>

              {isActive ? (
                <div className="space-y-1.5 pt-2">
                  <div className="flex items-baseline justify-between font-mono text-[11px] text-subtle">
                    <span>Isolated Mastery</span>
                    <span className="text-ink font-medium">
                      {done} / {total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-[2px] bg-surface border border-line/70">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor:
                          meta.level === "n4"
                            ? "var(--bandori-rose)"
                            : "var(--mygo-blue)",
                      }}
                    />
                  </div>
                </div>
              ) : (
                <ul className="space-y-1 pt-1 text-xs text-subtle">
                  {meta.plannedSyllabus.slice(0, 3).map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-line mt-0.5" aria-hidden="true">
                        —
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-line/70 pt-4">
              <span className="font-mono text-[11px] text-subtle">
                /{meta.level}
              </span>
              <Button
                href={`/${meta.level}`}
                variant={isActive ? (meta.level === "n4" ? "rose" : "primary") : "secondary"}
                size="sm"
              >
                {isActive ? "Enter Stage →" : "View Roadmap →"}
              </Button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
