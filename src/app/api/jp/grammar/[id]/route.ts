import { NextResponse } from "next/server";
import { getGrammarDetail } from "@/lib/jp/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const decoded = decodeURIComponent(id);
    const grammar = getGrammarDetail(decoded);
    if (!grammar) {
      return NextResponse.json({ error: `Grammar pattern "${decoded}" not found.` }, { status: 404 });
    }
    return NextResponse.json(grammar);
  } catch (err) {
    console.error("[GET /api/jp/grammar/[id]]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load grammar detail." },
      { status: 500 }
    );
  }
}
