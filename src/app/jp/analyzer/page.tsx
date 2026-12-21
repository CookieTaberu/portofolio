import type { Metadata } from "next";
import { AnalyzerClient } from "@/components/jp/tools";

export const metadata: Metadata = {
  title: "Text Analyzer",
  description:
    "Interactive Japanese text tokenizer using Intl.Segmenter('ja'), de-inflection, known/unknown coverage, and per-level JLPT distribution.",
};

export default function AnalyzerPage() {
  return <AnalyzerClient />;
}
