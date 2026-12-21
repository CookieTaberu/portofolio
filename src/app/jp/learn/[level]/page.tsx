import { notFound } from "next/navigation";
import { CourseOverviewClient, parseLevelSlug } from "@/components/jp/learn";

export default async function LearnCourseOverviewPage({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const { level: raw } = await params;
  const level = parseLevelSlug(raw);
  if (!level) notFound();
  return <CourseOverviewClient level={level} />;
}
