import { notFound } from "next/navigation";
import { VocabModuleClient, parseLevelSlug } from "@/components/jp/learn";

export default async function LearnVocabularyPage({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const { level: raw } = await params;
  const level = parseLevelSlug(raw);
  if (!level) notFound();
  return <VocabModuleClient level={level} />;
}
