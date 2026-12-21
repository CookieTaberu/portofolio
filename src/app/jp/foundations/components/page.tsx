import type { Metadata } from "next";
import { FoundationsNav } from "@/components/jp/foundations/FoundationsNav";
import { ComponentsExplorerClient } from "@/components/jp/foundations/ComponentsExplorerClient";
import { CourseTag, JpBadge } from "@/components/jp/ui";

export const metadata: Metadata = {
  title: "50 Core Radicals & Components",
  description:
    "Progressive explorer for 50 high-frequency kanji radicals and visual components with position categories, KanjiVG stroke order, and semantic vs phonetic guide.",
};

export default function FoundationsComponentsPage() {
  return (
    <div className="space-y-6 pb-10">
      <FoundationsNav />

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <CourseTag courseId="foundations" />
          <JpBadge tone="neutral" mono>50 Core Radicals</JpBadge>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight" style={{ color: "var(--jp-text)" }}>
          Core Radicals &amp; Kanji Components{" "}
          <span className="jp-font-mincho font-normal opacity-75" lang="ja">部首</span>
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
          Learn the building blocks that appear across thousands of kanji. Filter by position
          (hen, tsukuri, kanmuri, kamae, tare, nyō) or stroke count, and click any radical to
          inspect verified KanjiVG stroke order.
        </p>
      </header>

      <ComponentsExplorerClient />
    </div>
  );
}
