import type { Metadata } from "next";
import { VocabularyDetailClient } from "@/components/jp/tools";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const label = decodeURIComponent(id);
  return {
    title: `Vocabulary ${label}`,
    description:
      "Full canonical JMdict entry with written forms, reading restrictions, distinct senses, conjugation table, linked kanji, and Tatoeba examples.",
  };
}

export default async function VocabularyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <VocabularyDetailClient rawId={id} />;
}
