import { NextResponse } from "next/server";
import { getReadingPassageDetail } from "@/lib/jp/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const decoded = decodeURIComponent(slug);
    const passage = getReadingPassageDetail(decoded);
    if (!passage) {
      return NextResponse.json({ error: `Reading passage "${decoded}" not found.` }, { status: 404 });
    }
    return NextResponse.json(passage);
  } catch (err) {
    console.error("[GET /api/jp/reading/[slug]]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load reading passage." },
      { status: 500 }
    );
  }
}
