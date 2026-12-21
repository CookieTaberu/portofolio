import { notFound } from "next/navigation";
import { MockExamClient, parseLevelSlug } from "@/components/jp/learn";

export default async function LearnExamPage({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const { level: raw } = await params;
  const level = parseLevelSlug(raw);
  if (!level) notFound();
  return <MockExamClient level={level} />;
}
