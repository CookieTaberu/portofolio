import type { Metadata } from "next";
import { FoundationsNav } from "@/components/jp/foundations/FoundationsNav";
import { FoundationsAssessmentClient } from "@/components/jp/foundations/FoundationsAssessmentClient";
import { CourseTag, JpBadge } from "@/components/jp/ui";

export const metadata: Metadata = {
  title: "Foundations → N5 Transition Assessment",
  description:
    "Randomized 24-question written assessment covering Hiragana, Katakana, extended loanword pairs, confusable shapes, core radicals, and mora rules.",
};

export default function FoundationsAssessmentPage() {
  return (
    <div className="space-y-6 pb-10">
      <FoundationsNav />

      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <CourseTag courseId="foundations" />
          <JpBadge tone="neutral" mono>Advisory · Non-Locking</JpBadge>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight" style={{ color: "var(--jp-text)" }}>
          Foundations Exit Assessment{" "}
          <span className="jp-font-mincho font-normal opacity-75" lang="ja">確認テスト</span>
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed" style={{ color: "var(--jp-text-muted)" }}>
          Check your written readiness across all Foundations domains and see which sections are
          steady versus worth a brief review before starting JLPT N5.
        </p>
      </header>

      <FoundationsAssessmentClient />
    </div>
  );
}
