import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PracticeSessionClient, parseLevelSlug } from "@/components/jp/learn";

export default async function LearnPracticePage({
  params,
}: {
  params: Promise<{ level: string }>;
}) {
  const { level: raw } = await params;
  const level = parseLevelSlug(raw);
  if (!level) notFound();
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm">Loading practice session…</div>}>
      <PracticeSessionClient level={level} />
    </Suspense>
  );
}
