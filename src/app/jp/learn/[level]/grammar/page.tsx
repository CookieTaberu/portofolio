import { notFound } from "next/navigation";
import { GrammarModuleClient, parseLevelSlug } from "@/components/jp/learn";

export default async function LearnGrammarPage({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const { level: raw } = await params;
  const level = parseLevelSlug(raw);
  if (!level) notFound();
  return <GrammarModuleClient level={level} />;
}
