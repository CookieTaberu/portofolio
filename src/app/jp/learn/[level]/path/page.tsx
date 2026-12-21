import { notFound } from "next/navigation";
import { LearningPathClient, parseLevelSlug } from "@/components/jp/learn";

export default async function LearnCoursePathPage({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const { level: raw } = await params;
  const level = parseLevelSlug(raw);
  if (!level) notFound();
  return <LearningPathClient level={level} />;
}
