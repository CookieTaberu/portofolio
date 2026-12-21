import React from "react";
import { Button, MyGoEmblem, SectionHeader, SpecTag } from "@/components/jp/ui";
import type { LevelMeta } from "@/data/jlpt/types";

export interface ComingSoonLevelViewProps {
  meta: LevelMeta;
}

export function ComingSoonLevelView({ meta }: ComingSoonLevelViewProps) {
  return (
    <main className="w-full min-h-[calc(100vh-4rem)]">
      <section className="w-full border-b border-line bg-surface/40">
        <div className="mx-auto w-full max-w-[1600px] px-4 py-12 sm:px-8 sm:py-16 lg:px-12 2xl:px-16">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <MyGoEmblem size={22} />
                <SpecTag tone={meta.accent}>JLPT {meta.code}</SpecTag>
                <SpecTag tone="default">Reserved Stage</SpecTag>
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium tracking-[-0.025em] text-ink">
                {meta.stageTitle}
              </h1>
              <p className="font-jp text-base text-muted" lang="ja">
                {meta.jpTitle}
              </p>
              <p className="text-sm sm:text-base leading-relaxed text-muted">
                {meta.tagline}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Button variant="primary" href="/n5">
                Open N5 Stage →
              </Button>
              <Button variant="secondary" href="/n4">
                Open N4 Stage →
              </Button>
              <Button variant="ghost" href="/">
                Back to Hub
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="w-full py-12 sm:py-16">
        <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-8 lg:px-12 2xl:px-16 space-y-8">
          <SectionHeader
            index={meta.code}
            eyebrow="Planned Written Syllabus"
            jpSubtitle="予定カリキュラム"
            title={`What lands inside /${meta.level} next`}
            subtitle="Every JLPT level stays strictly separated in its own route and mastery log. Written sections only — no listening drills."
            accent={meta.accent}
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {meta.plannedSyllabus.map((item, idx) => (
              <div
                key={idx}
                className="notebook-lines rounded-[4px] border border-line bg-card p-5 space-y-2"
              >
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
                  Slot {String(idx + 1).padStart(2, "0")}
                </span>
                <p className="text-sm leading-relaxed text-ink">{item}</p>
              </div>
            ))}
          </div>

          <div className="rounded-[4px] border border-dashed border-line bg-surface/40 p-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted">
              Until <span className="font-mono text-ink">{meta.code}</span> goes live, clear your{" "}
              <span className="font-mono text-ink">N5</span> and{" "}
              <span className="font-mono text-ink">N4</span> written foundations first.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" href="/n5">
                Study N5
              </Button>
              <Button variant="secondary" size="sm" href="/n4">
                Study N4
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
