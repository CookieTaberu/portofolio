import { notFound } from "next/navigation";
import { ReadingIndexClient, parseLevelSlug } from "@/components/jp/learn";

export default async function LearnReadingIndexPage({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const { level: raw } = await params;
  const level = parseLevelSlug(raw);
  if (!level) notFound();
  return <ReadingIndexClient level={level} />;
}
