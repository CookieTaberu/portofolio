import { Suspense } from "react";
import type { Metadata } from "next";
import { PracticeClient } from "@/components/jp/tools";

export const metadata: Metadata = {
  title: "Practice & Placement",
  description:
    "Cross-level custom Japanese practice and text-only Placement Assessment across Kana, Kanji, Vocabulary, Grammar, and Reading.",
};

export default function PracticePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-10 text-xs" style={{ color: "var(--jp-text-subtle)" }}>
          Loading practice workspace...
        </div>
      }
    >
      <PracticeClient />
    </Suspense>
  );
}
