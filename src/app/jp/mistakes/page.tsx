import type { Metadata } from "next";
import { MistakesClient } from "@/components/jp/tools";

export const metadata: Metadata = {
  title: "Mistake Notebook",
  description:
    "Grouped recurring Japanese learning errors across particles, kana, kanji readings, conjugations, grammar, and vocabulary recall.",
};

export default function MistakesPage() {
  return <MistakesClient />;
}
