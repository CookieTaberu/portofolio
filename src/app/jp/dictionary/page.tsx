import { Suspense } from "react";
import type { Metadata } from "next";
import { DictionaryView } from "@/components/jp/tools";

export const metadata: Metadata = {
  title: "Dictionary",
  description:
    "Server-paginated search across 211,308 JMdict vocabulary entries, 13,108 KANJIDIC2 kanji, and 526 OpenJLPT grammar patterns with automatic de-inflection.",
};

export default function DictionaryPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10 text-xs" style={{ color: "var(--jp-text-subtle)" }}>
          Loading dictionary...
        </div>
      }
    >
      <DictionaryView />
    </Suspense>
  );
}
