import { NextResponse } from "next/server";
import { listAssessments } from "@/lib/jp/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const data = listAssessments({
      courseId: searchParams.get("courseId"),
      level: searchParams.get("level"),
      type: searchParams.get("type"),
    });
    return NextResponse.json(data);
  } catch (err) {
    console.error("[GET /api/jp/assessments]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load assessments." },
      { status: 500 }
    );
  }
}
