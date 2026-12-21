import { NextResponse } from "next/server";
import { decodeCharParam, getKanjiDetail } from "@/lib/jp/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ char: string }> }
) {
  try {
    const { char } = await context.params;
    const decoded = decodeCharParam(char);
    const kanji = getKanjiDetail(decoded);
    if (!kanji) {
      return NextResponse.json({ error: `Kanji "${decoded}" not found.` }, { status: 404 });
    }
    return NextResponse.json(kanji);
  } catch (err) {
    console.error("[GET /api/jp/kanji/[char]]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load kanji detail." },
      { status: 500 }
    );
  }
}
