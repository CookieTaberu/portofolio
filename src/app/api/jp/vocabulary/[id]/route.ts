import { NextResponse } from "next/server";
import { getVocabularyDetail } from "@/lib/jp/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const decoded = decodeURIComponent(id);
    const entry = getVocabularyDetail(decoded);
    if (!entry) {
      return NextResponse.json({ error: `Vocabulary entry "${decoded}" not found.` }, { status: 404 });
    }
    return NextResponse.json(entry);
  } catch (err) {
    console.error("[GET /api/jp/vocabulary/[id]]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load vocabulary entry." },
      { status: 500 }
    );
  }
}
