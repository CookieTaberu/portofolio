import { notFound } from "next/navigation";
import { LessonEngineClient, parseLevelSlug } from "@/components/jp/learn";

export default async function LearnLessonPage({
  params,
}: {
  params: Promise<{ level: string; lessonId: string }>;
}) {
  const { level: raw, lessonId } = await params;
  const level = parseLevelSlug(raw);
  if (!level || !lessonId) notFound();
  return <LessonEngineClient level={level} lessonId={decodeURIComponent(lessonId)} />;
}
