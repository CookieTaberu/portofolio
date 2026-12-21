import { NextResponse } from "next/server";
import { getAssessmentDetail } from "@/lib/jp/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const decoded = decodeURIComponent(id);
    const assessment = getAssessmentDetail(decoded, searchParams.get("seed"));
    if (!assessment) {
      return NextResponse.json({ error: `Assessment "${decoded}" not found.` }, { status: 404 });
    }
    return NextResponse.json(assessment);
  } catch (err) {
    console.error("[GET /api/jp/assessments/[id]]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load assessment." },
      { status: 500 }
    );
  }
}
