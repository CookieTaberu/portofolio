import type { Metadata } from "next";
import { FoundationsNav } from "@/components/jp/foundations/FoundationsNav";
import { FoundationsPracticeClient } from "@/components/jp/foundations/FoundationsPracticeClient";
import { CourseTag, JpBadge } from "@/components/jp/ui";

export const metadata: Metadata = {
  title: "Foundations Practice & Confusable Pairs",
  description:
    "Randomized non-chart-order trainer for kana recognition, romaji recall, strict kana typing, confusable-character pairs, and mixed quizzes.",
};

export default async function FoundationsPracticePage({
  searchParams,
}: {
  searchParams: Promise<{ script?: string }>;
}) {
  const params = await searchParams;
  const rawScript = params.script?.toLowerCase();
  const initialScript =
    rawScript === "hiragana" || rawScript === "katakana" ? rawScript : "both";

  return (
    <div className="space-y-6 pb-10">
      <FoundationsNav />

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <CourseTag courseId="foundations" />
          <JpBadge tone="blue" mono>Strict Orthographic Grading</JpBadge>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight" style={{ color: "var(--jp-text)" }}>
          Foundations Practice{" "}
          <span className="jp-font-mincho font-normal opacity-75" lang="ja">練習</span>
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
          Train outside chart order so you recall characters by shape rather than position. Drills
          grade strictly against small kana, dakuten, handakuten, and long vowels, logging misses
          straight into your Mistake Notebook.
        </p>
      </header>

      <FoundationsPracticeClient initialScript={initialScript} />
    </div>
  );
}
