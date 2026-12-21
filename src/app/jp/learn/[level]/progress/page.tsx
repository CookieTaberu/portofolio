import { notFound } from "next/navigation";
import { CourseProgressClient, parseLevelSlug } from "@/components/jp/learn";

export default async function LearnProgressPage({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const { level: raw } = await params;
  const level = parseLevelSlug(raw);
  if (!level) notFound();
  return <CourseProgressClient level={level} />;
}
