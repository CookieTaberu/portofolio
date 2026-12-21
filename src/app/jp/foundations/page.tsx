import type { Metadata } from "next";
import { FoundationsNav } from "@/components/jp/foundations/FoundationsNav";
import { FoundationsOverviewClient } from "@/components/jp/foundations/FoundationsOverviewClient";

export const metadata: Metadata = {
  title: "Foundations — Kana & Core Radicals",
  description:
    "Six thematic units covering complete Hiragana, complete Katakana with extended foreign combinations, mora rules, confusable pairs, and 50 core kanji radicals.",
};

export default function FoundationsOverviewPage() {
  return (
    <div className="space-y-6 pb-8">
      <FoundationsNav />
      <FoundationsOverviewClient />
    </div>
  );
}
