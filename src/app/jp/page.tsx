import React from "react";
import {
  Button,
  MyGoEmblem,
  RubyText,
  SectionHeader,
  SpecTag,
} from "@/components/jp/ui";
import {
  SeparatedProgressPanel,
  SetlistGrid,
} from "@/components/jp/home/HomeHubClient";
import { LEVEL_METAS, getActiveLevelData } from "@/data/jlpt/registry";

export default function JpHubPage() {
  const n5Data = getActiveLevelData("n5");
  const n4Data = getActiveLevelData("n4");
  const totals = {
    n5: n5Data.totalStudyItems,
    n4: n4Data.totalStudyItems,
  };

  return (
    <main className="w-full">
      {/* Full-width Hero */}
      <section className="w-full border-b border-line bg-surface/35">
        <div className="mx-auto w-full max-w-[1600px] px-4 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20 2xl:px-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            {/* Left: Manifesto & CTAs */}
            <div className="lg:col-span-7 space-y-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <MyGoEmblem size={26} />
                <SpecTag tone="mygo">Maigo JLPT</SpecTag>
                <SpecTag tone="rose">Written Only · No Listening</SpecTag>
              </div>

              <h1
                className="font-jp text-3xl sm:text-5xl xl:text-[54px] font-medium leading-[1.6] tracking-[-0.01em] text-ink"
                lang="ja"
              >
                <span className="text-subtle" aria-hidden="true">
                  「
                </span>
                <RubyText forceFurigana text="{迷子|まいご}でもいい、" />
                <br className="hidden sm:inline" />
                <RubyText forceFurigana text="{迷子|まいご}でも{進|すす}め。" />
                <span className="text-subtle" aria-hidden="true">
                  」
                </span>
              </h1>

              <p className="max-w-2xl text-base sm:text-lg leading-relaxed text-muted">
                A quiet, editorial{" "}
                <strong className="text-ink font-medium">
                  written JLPT N5 &amp; N4 trainer
                </strong>{" "}
                — zero listening clutter. Built around the exact{" "}
                <strong className="text-ink font-medium">
                  Kanji traps, Vocab pairs, Grammar contrasts, Reading passages,
                </strong>{" "}
                and{" "}
                <strong className="text-ink font-medium">
                  Star-Order Drills
                </strong>{" "}
                that actually trip learners up.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button href="/n5" variant="primary" size="md">
                  Start N5 Stage →
                </Button>
                <Button href="/n4" variant="rose" size="md">
                  Start N4 Stage →
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 font-mono text-[11px] uppercase tracking-[0.06em] text-subtle">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full bg-kanji"
                    aria-hidden="true"
                  />
                  Kanji {n5Data.kanjiTraps.length + n4Data.kanjiTraps.length}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full bg-vocab"
                    aria-hidden="true"
                  />
                  Vocab {n5Data.vocabTraps.length + n4Data.vocabTraps.length}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full bg-grammar"
                    aria-hidden="true"
                  />
                  Grammar{" "}
                  {n5Data.grammarTraps.length + n4Data.grammarTraps.length}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full bg-reading"
                    aria-hidden="true"
                  />
                  Reading {n5Data.readings.length + n4Data.readings.length}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full bg-rose"
                    aria-hidden="true"
                  />
                  Drills {n5Data.drills.length + n4Data.drills.length}
                </span>
              </div>
            </div>

            {/* Right: Live Separated Progress Summary */}
            <div className="lg:col-span-5">
              <SeparatedProgressPanel n5Total={totals.n5} n4Total={totals.n4} />
            </div>
          </div>
        </div>
      </section>

      {/* Full-width Setlist Grid */}
      <section className="w-full py-12 sm:py-16">
        <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-8 lg:px-12 2xl:px-16 space-y-8">
          <SectionHeader
            index="01"
            eyebrow="Setlist Stages"
            jpSubtitle="級別ステージ"
            title="Five Strictly Separated JLPT Levels"
            subtitle="Pick your stage. N5 and N4 are live now with independent mastery logs; N3 through N1 are reserved for upcoming written syllabi."
            accent="mygo"
          />

          <SetlistGrid metas={LEVEL_METAS} totals={totals} />
        </div>
      </section>

      {/* Minimal Editorial Footer */}
      <footer className="w-full border-t border-line bg-surface/35">
        <div className="mx-auto flex w-full max-w-[1600px] flex-col gap-3 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12 2xl:px-16">
          <div className="flex items-center gap-2.5 text-xs text-muted">
            <MyGoEmblem size={18} />
            <span>
              Maigo JLPT — Written-only study notebook. Toggle Furigana anytime
              in the header.
            </span>
          </div>
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-subtle">
            N5 · N4 Active · N3–N1 Planned
          </p>
        </div>
      </footer>
    </main>
  );
}
