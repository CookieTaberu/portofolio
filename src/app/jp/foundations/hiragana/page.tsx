import type { Metadata } from "next";
import { HIRAGANA_ENTRIES } from "../../../../../data/curriculum/foundations";
import { FoundationsNav } from "@/components/jp/foundations/FoundationsNav";
import { KanaChartView } from "@/components/jp/foundations/KanaChartView";
import { WrittenPronunciationGuide } from "@/components/jp/foundations/WrittenPronunciationGuide";
import { CourseTag, JpBadge } from "@/components/jp/ui";

export const metadata: Metadata = {
  title: "Hiragana Chart & Stroke Order",
  description:
    "Complete Hiragana charts (Gojūon, Dakuten, Handakuten, Yōon, Small っ), interactive KanjiVG stroke-order viewer, and written pronunciation rules.",
};

export default function FoundationsHiraganaPage() {
  return (
    <div className="space-y-6 pb-10">
      <FoundationsNav />

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <CourseTag courseId="foundations" />
          <JpBadge tone="neutral" mono>46 + 20 + 5 + 33 + っ</JpBadge>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight" style={{ color: "var(--jp-text)" }}>
          Hiragana <span className="jp-font-mincho font-normal opacity-75" lang="ja">ひらがな</span>
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
          Complete syllabary charts with animated KanjiVG stroke order on click, Hepburn vs Kunrei
          romanization, and a written guide to mora timing, long vowels, and particle spelling.
        </p>
      </header>

      <KanaChartView
        script="hiragana"
        entries={HIRAGANA_ENTRIES}
        extraFooter={<WrittenPronunciationGuide />}
      />
    </div>
  );
}
