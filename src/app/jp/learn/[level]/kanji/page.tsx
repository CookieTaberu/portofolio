import { notFound } from "next/navigation";
import { KanjiBrowserClient, parseLevelSlug } from "@/components/jp/learn";

export default async function LearnKanjiPage({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const { level: raw } = await params;
  const level = parseLevelSlug(raw);
  if (!level) notFound();
  return <KanjiBrowserClient level={level} />;
}
