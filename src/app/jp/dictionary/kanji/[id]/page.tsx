import type { Metadata } from "next";
import { KanjiSheetClient } from "@/components/jp/tools";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const char = decodeURIComponent(id);
  return {
    title: `${char} — Kanji Study Sheet`,
    description: `Stroke order, On/Kun readings, radicals, components, and cross-level vocabulary for kanji ${char}.`,
  };
}

export default async function KanjiDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <KanjiSheetClient rawId={id} />;
}
