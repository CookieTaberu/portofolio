import type { Metadata } from "next";
import { KATAKANA_ENTRIES, LONG_VOWEL_RULES } from "../../../../../data/curriculum/foundations";
import { FoundationsNav } from "@/components/jp/foundations/FoundationsNav";
import { KanaChartView } from "@/components/jp/foundations/KanaChartView";
import { CourseTag, JpBadge, JpSurface } from "@/components/jp/ui";

export const metadata: Metadata = {
  title: "Katakana Chart & Extended Foreign Sounds",
  description:
    "Complete Katakana charts including 46 basic, 20 dakuten, 5 handakuten, 33 yōon, small ッ, ー chōonpu, and 19 extended loanword combinations with KanjiVG stroke order.",
};

export default function FoundationsKatakanaPage() {
  const kataRule = LONG_VOWEL_RULES.find((r) => r.script === "katakana");

  return (
    <div className="space-y-6 pb-10">
      <FoundationsNav />

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <CourseTag courseId="foundations" />
          <JpBadge tone="pink" mono>46 + 20 + 5 + 33 + ッ/ー + 19 Extended</JpBadge>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight" style={{ color: "var(--jp-text)" }}>
          Katakana <span className="jp-font-mincho font-normal opacity-75" lang="ja">カタカナ</span>
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
          Angular syllabary used for loanwords, foreign names, technical terms, and emphasis —
          including all 19 modern extended combinations (ファ–フォ, ティ/ディ/トゥ/ドゥ,
          ウィ/ウェ/ウォ, チェ/シェ/ジェ, ヴァ–ヴォ). Click any entry to preview KanjiVG strokes.
        </p>
      </header>

      <KanaChartView
        script="katakana"
        entries={KATAKANA_ENTRIES}
        extraFooter={
          kataRule ? (
            <JpSurface as="section" tone="notebook" padding="md" className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold" style={{ color: "var(--jp-text)" }}>
                  Chōonpu Long-Vowel Rule ({kataRule.pattern})
                </h2>
                <JpBadge tone="neutral" mono>1 Mora Bar</JpBadge>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
                {kataRule.rule} Do not confuse ー with the kanji 一 (one) — in horizontal writing it
                sits centered between angular kana; in vertical writing it rotates 90°.
              </p>
              <div className="flex flex-wrap gap-2">
                {kataRule.examples.map((ex) => (
                  <span
                    key={ex.word}
                    className="inline-flex items-baseline gap-1.5 rounded-[6px] border px-2.5 py-1 text-xs"
                    style={{
                      backgroundColor: "var(--jp-surface-deep)",
                      borderColor: "var(--jp-border)",
                    }}
                  >
                    <span className="jp-font-jp font-medium" style={{ color: "var(--jp-text)" }} lang="ja">
                      {ex.word}
                    </span>
                    <span className="font-mono text-[10px]" style={{ color: "var(--jp-text-subtle)" }}>
                      {ex.romaji}
                    </span>
                    <span className="text-[11px]" style={{ color: "var(--jp-text-muted)" }}>
                      — {ex.meaning}
                    </span>
                  </span>
                ))}
              </div>
            </JpSurface>
          ) : null
        }
      />
    </div>
  );
}
