import { notFound } from "next/navigation";
import { ReadingComprehensionClient, parseLevelSlug } from "@/components/jp/learn";

export default async function LearnReadingDetailPage({
  params,
}: {
  params: Promise<{ level: string; slug: string }>;
}) {
  const { level: raw, slug } = await params;
  const level = parseLevelSlug(raw);
  if (!level || !slug) notFound();
  return <ReadingComprehensionClient level={level} slug={decodeURIComponent(slug)} />;
}
